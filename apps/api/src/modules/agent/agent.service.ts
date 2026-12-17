import { MastraClient, MastraClientError } from "@mastra/client-js"
import type { Response } from "express"
import { z } from "zod"

import { createInvitationApprovalToken } from "../auth/auth.service.js"
import { findInvitationIdentity } from "../invitations/invitations.service.js"
import { listJoiners } from "../joiners/joiners.service.js"
import {
  toolActivity,
  type ChatEntry,
  type ToolActivity,
} from "./agent-activity.js"
import {
  invitationApprovalSchema,
  invitationUpdateApprovalSchema,
  type InvitationApproval,
} from "./agent.dto.js"

const agentId = "xhs-assistant"
const invitationTool = "createInvitation"
const updateInvitationTool = "updateInvitation"
function isApprovalTool(
  name: string | undefined
): name is typeof invitationTool | typeof updateInvitationTool {
  return name === invitationTool || name === updateInvitationTool
}
const invitationResultSchema = z.discriminatedUnion("outcome", [
  z.object({ outcome: z.enum(["created", "updated"]), invitationId: z.uuid() }),
  z.object({
    outcome: z.enum(["rejected", "unconfirmed"]),
    message: z.string(),
  }),
])

const baseUrlSchema = z.url({ protocol: /^https?$/ })
const unavailableMessage =
  "The assistant is unavailable. Check the Mastra connection and chat storage."

type Approval = {
  runId: string
  toolCallId: string
  invitation:
    | InvitationApproval
    | z.infer<typeof invitationUpdateApprovalSchema>["invitation"]
  joiners?: string[]
  update?: { invitationId: string; shopName?: string; visitDatetime?: string }
}

type ApprovalRequest = Pick<Approval, "runId" | "toolCallId"> & {
  decision: "approve" | "decline"
}

type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool"; activity: ToolActivity }
  | { type: "approval"; approval: Approval }
  | {
      type: "invitation-result"
      result: z.infer<typeof invitationResultSchema>
    }
  | { type: "error"; message: string }
  | { type: "done" }

type RemoteAgent = ReturnType<MastraClient["getAgent"]>
type AgentStream = Awaited<ReturnType<RemoteAgent["stream"]>>

class AgentRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message)
  }
}

function connectToAgent(signal?: AbortSignal) {
  const parsed = baseUrlSchema.safeParse(
    process.env.MASTRA_BASE_URL?.trim() || "http://127.0.0.1:4112"
  )
  if (!parsed.success)
    throw new AgentRequestError(
      503,
      "MASTRA_BASE_URL must be an HTTP or HTTPS URL."
    )

  const client = new MastraClient({
    baseUrl: parsed.data.replace(/\/+$/, ""),
    retries: 0,
    abortSignal: signal,
  })
  return { client, agent: client.getAgent(agentId) }
}

async function logMastraConnection() {
  try {
    const { client } = connectToAgent(AbortSignal.timeout(5_000))
    const agents = await client.listAgents(undefined, true)
    if (!agents?.[agentId]) {
      throw new AgentRequestError(502, `Agent ${agentId} is missing.`)
    }
    console.log(`Connected to Mastra (${agentId})`)
  } catch (error) {
    const reason =
      error instanceof MastraClientError
        ? `HTTP ${error.status}`
        : error instanceof AgentRequestError
          ? error.message
          : error instanceof Error
            ? error.name
            : "Unknown error"
    console.error(`Failed to connect to Mastra (${agentId}): ${reason}`)
  }
}

async function activeThread(client: MastraClient, resourceId: string) {
  const { threads } = await client.listMemoryThreads({
    agentId,
    resourceId,
    perPage: 1,
    orderBy: { field: "createdAt", direction: "DESC" },
  })
  return threads.find((thread) => thread.resourceId === resourceId)?.id
}

async function createThread(client: MastraClient, resourceId: string) {
  const thread = await client.createMemoryThread({
    agentId,
    resourceId,
    title: "XHS Assistant",
  })
  return thread.id
}

async function approvalDetails(
  runId: string,
  toolCallId: string,
  toolName: string,
  args: unknown
): Promise<Approval> {
  if (toolName === updateInvitationTool) {
    const proposal = invitationUpdateApprovalSchema.safeParse(args)
    if (!proposal.success)
      throw new AgentRequestError(
        502,
        "The assistant returned an invalid invitation update."
      )

    const { invitationId, invitation, joinerIds } = proposal.data
    const [target, joiners] = await Promise.all([
      findInvitationIdentity(invitationId),
      joinerIds === undefined ? undefined : joinerNames(joinerIds),
    ])
    return {
      runId,
      toolCallId,
      invitation,
      joiners,
      update: {
        invitationId,
        shopName: target?.shopName,
        visitDatetime: target?.visitDatetime?.toISOString(),
      },
    }
  }

  const invitation = invitationApprovalSchema.safeParse(args)
  if (!invitation.success)
    throw new AgentRequestError(
      502,
      "The assistant returned an invalid invitation proposal."
    )

  return {
    runId,
    toolCallId,
    invitation: invitation.data,
    joiners: await joinerNames(invitation.data.joinerIds ?? []),
  }
}

async function joinerNames(ids: string[]) {
  if (!ids.length) return []
  const names = new Map((await listJoiners()).map(({ id, name }) => [id, name]))
  return ids.map((id) => names.get(id.toLowerCase()) ?? id)
}

async function pendingCalls(
  agent: RemoteAgent,
  resourceId: string,
  threadId: string
) {
  const { runs } = await agent.listSuspendedRuns({ resourceId, threadId })
  return runs
    .filter((run) => run.threadId === threadId && run.resourceId === resourceId)
    .flatMap(({ runId, toolCalls }) =>
      toolCalls.flatMap(({ toolCallId, toolName, requiresApproval, args }) =>
        requiresApproval && isApprovalTool(toolName) && toolCallId
          ? [{ runId, toolCallId, toolName, args }]
          : []
      )
    )
}

async function readChat(resourceId: string, signal: AbortSignal) {
  const { client, agent } = connectToAgent(signal)
  const threadId = await activeThread(client, resourceId)
  if (!threadId) return { messages: [], approvals: [] }

  const pending = pendingCalls(agent, resourceId, threadId).then((calls) =>
    Promise.all(
      calls.map(({ runId, toolCallId, toolName, args }) =>
        approvalDetails(runId, toolCallId, toolName, args)
      )
    )
  )
  const history = async () => {
    const messages = new Map<string, ChatEntry>()
    let proposalTextIds: string[] | undefined
    for (let page = 0; ; page++) {
      const response = await client.listThreadMessages(threadId, {
        agentId,
        resourceId,
        page,
        perPage: 100,
        orderBy: { field: "createdAt", direction: "ASC" },
      })
      for (const message of response.messages) {
        const { role } = message
        if (role === "user") proposalTextIds = undefined
        for (const [index, part] of message.content.parts.entries()) {
          if (
            part.type === "text" &&
            part.text &&
            (role === "user" || role === "assistant")
          ) {
            const id = `${message.id}:${index}`
            messages.set(id, { id, role, text: part.text })
            if (role === "assistant") proposalTextIds?.push(id)
          } else if (part.type === "tool-invocation") {
            const invocation = part.toolInvocation
            const { state } = invocation
            const activity = toolActivity(
              invocation,
              state === "output-denied"
                ? "declined"
                : state === "output-error" || invocation.isError
                  ? "failed"
                  : state === "result"
                    ? "completed"
                    : state === "approval-requested"
                      ? "awaiting-approval"
                      : "running"
            )
            if (!activity) continue
            if (
              activity.name === "prepareInvitation" &&
              activity.output?.outcome === "ready_for_approval"
            ) {
              proposalTextIds ??= []
            } else if (activity.name === invitationTool && proposalTextIds) {
              // Older runs may have saved a written proposal before the approval call.
              for (const id of proposalTextIds) messages.delete(id)
              proposalTextIds = undefined
            }
            messages.set(activity.id, {
              ...messages.get(activity.id),
              ...activity,
            })
          }
        }
      }
      if (!response.hasMore) return Array.from(messages.values())
    }
  }

  const [messages, approvals] = await Promise.all([history(), pending])
  return { messages, approvals }
}

async function resetChat(resourceId: string, signal: AbortSignal) {
  await createThread(connectToAgent(signal).client, resourceId)
  return { messages: [], approvals: [] }
}

async function openChat(
  resourceId: string,
  message: string,
  signal: AbortSignal
): Promise<AgentStream> {
  const { client, agent } = connectToAgent(signal)
  const thread =
    (await activeThread(client, resourceId)) ??
    (await createThread(client, resourceId))
  if ((await pendingCalls(agent, resourceId, thread)).length) {
    throw new AgentRequestError(
      409,
      "Approve or decline the pending invitation before sending another message."
    )
  }
  return agent.stream(message, { memory: { resource: resourceId, thread } })
}

async function decideApproval(
  resourceId: string,
  input: ApprovalRequest,
  signal: AbortSignal
): Promise<AgentStream> {
  const { client, agent } = connectToAgent(signal)
  const threadId = await activeThread(client, resourceId)
  const calls = threadId ? await pendingCalls(agent, resourceId, threadId) : []
  if (
    !calls.some(
      ({ runId, toolCallId }) =>
        runId === input.runId && toolCallId === input.toolCallId
    )
  ) {
    throw new AgentRequestError(
      409,
      "This invitation is no longer awaiting approval in your active chat."
    )
  }

  const params = { runId: input.runId, toolCallId: input.toolCallId }
  return input.decision === "approve"
    ? agent.approveToolCall({
        ...params,
        requestContext: { xhsInvitationApprovalToken: createInvitationApprovalToken() },
      })
    : agent.declineToolCall(params)
}

async function relayStream(response: Response, stream: AgentStream) {
  response.set({
    "Cache-Control": "no-cache, no-transform",
    "Content-Type": "text/event-stream; charset=utf-8",
    "X-Accel-Buffering": "no",
  })
  response.flushHeaders()
  const emit = (event: AgentEvent) => {
    if (!response.destroyed)
      response.write(`data: ${JSON.stringify(event)}\n\n`)
  }
  const heartbeat = setInterval(() => {
    if (!response.destroyed) response.write(": keep-alive\n\n")
  }, 15_000)

  try {
    let reachedEnd = false
    let proposalText: string | undefined
    let showedApproval = false
    const emitActivity = (activity: ToolActivity | undefined) => {
      if (activity) emit({ type: "tool", activity })
    }
    await stream.processDataStream({
      onChunk: async (chunk) => {
        if (chunk.type === "text-delta") {
          if (showedApproval) return
          if (proposalText === undefined)
            emit({ type: "text", text: chunk.payload.text })
          else proposalText += chunk.payload.text
        } else if (
          chunk.type === "tool-call" ||
          chunk.type === "tool-call-resumed"
        ) {
          emitActivity(toolActivity(chunk.payload, "running"))
        } else if (
          chunk.type === "tool-call-approval" &&
          isApprovalTool(chunk.payload.toolName)
        ) {
          const { args, toolCallId, toolName } = chunk.payload
          emitActivity(toolActivity(chunk.payload, "awaiting-approval"))
          emit({
            type: "approval",
            approval: await approvalDetails(
              chunk.runId,
              toolCallId,
              toolName,
              args
            ),
          })
          showedApproval = true
          reachedEnd = true
        } else if (chunk.type === "tool-result" && !chunk.payload.preliminary) {
          const activity = toolActivity(
            chunk.payload,
            chunk.payload.isError ? "failed" : "completed"
          )
          // Wait to see whether this draft gets a card before relaying any proposal text.
          if (
            activity?.name === "prepareInvitation" &&
            activity.output?.outcome === "ready_for_approval"
          ) {
            proposalText ??= ""
          }
          emitActivity(activity)
          if (isApprovalTool(chunk.payload.toolName)) {
            const parsed = invitationResultSchema.safeParse(
              chunk.payload.result
            )
            if (parsed.success)
              emit({ type: "invitation-result", result: parsed.data })
          }
        } else if (chunk.type === "tool-error") {
          emitActivity(toolActivity(chunk.payload, "failed"))
        } else if (chunk.type === "tool-output-denied") {
          emitActivity(toolActivity(chunk.payload, "declined"))
        } else if (chunk.type === "error") {
          const error = chunk.payload.error
          if (
            error &&
            typeof error === "object" &&
            "message" in error &&
            typeof error.message === "string" &&
            /connect timeout|UND_ERR_CONNECT_TIMEOUT/i.test(error.message)
          ) {
            throw new AgentRequestError(
              504,
              "Azure OpenAI timed out while connecting. Reload the chat to check the outcome."
            )
          }
          throw new Error("Mastra stopped the run")
        } else if (chunk.type === "abort") {
          throw new Error("Mastra stopped the run")
        } else if (chunk.type === "finish") {
          reachedEnd = true
        }
      },
    })
    if (!reachedEnd) throw new Error("Mastra stream ended early")
    if (!showedApproval && proposalText?.trim())
      emit({ type: "text", text: proposalText })
    emit({ type: "done" })
  } catch (error) {
    console.error(
      "XHS Assistant stream failed",
      error instanceof AgentRequestError
        ? error.message
        : error instanceof Error
          ? error.name
          : "Unknown error"
    )
    emit({
      type: "error",
      message:
        error instanceof AgentRequestError
          ? error.message
          : "The assistant stream ended unexpectedly. Reload the chat to check the outcome.",
    })
  } finally {
    clearInterval(heartbeat)
    response.end()
  }
}

export {
  AgentRequestError,
  decideApproval,
  logMastraConnection,
  openChat,
  readChat,
  relayStream,
  resetChat,
  unavailableMessage,
}
