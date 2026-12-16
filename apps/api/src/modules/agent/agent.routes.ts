import { Router, type RequestHandler } from "express"
import { z } from "zod"

import { requireSession } from "../auth/auth.controller.js"
import { parseDto } from "../common/dto.js"
import { saveAgentDefaultJoiners } from "../joiners/joiners.service.js"
import {
  AgentRequestError,
  decideApproval,
  openChat,
  readChat,
  relayStream,
  resetChat,
  unavailableMessage,
} from "./agent.service.js"

const agentRouter: ReturnType<typeof Router> = Router()
const chatSchema = z.strictObject({
  message: z.string().trim().min(1).max(8_000),
})
const approvalSchema = z.strictObject({
  runId: z.string().min(1).max(256),
  toolCallId: z.string().min(1).max(256),
  decision: z.enum(["approve", "decline"]),
})
const resetSchema = z.strictObject({})
const invitationSettingsSchema = z
  .union([
    z.strictObject({ defaultJoinerIds: z.array(z.uuid()) }),
    z.strictObject({ defaultJoinerId: z.uuid().nullable() }),
  ])
  .transform((input) => {
    const ids =
      "defaultJoinerIds" in input
        ? input.defaultJoinerIds
        : input.defaultJoinerId
          ? [input.defaultJoinerId]
          : []
    return [...new Set(ids.map((id) => id.toLowerCase()))]
  })

// shortcut: chat mutations are serialized in the current single API process; use a shared lock before running multiple API replicas.
const activeRequests = new Set<string>()

function handleAgentRequest(
  handler: (
    resourceId: string,
    signal: AbortSignal,
    ...args: Parameters<RequestHandler>
  ) => Promise<void>,
  { mutation = false, keepRunning = false, timeout = 15_000 } = {}
): RequestHandler {
  return async (req, res, next) => {
    res.set("Cache-Control", "no-store")
    const resourceId = `xhs-management:${res.locals.user.id}`
    if (mutation && activeRequests.has(resourceId)) {
      res
        .status(409)
        .json({ message: "Wait for the current chat action to finish." })
      return
    }

    if (mutation) activeRequests.add(resourceId)
    const controller = new AbortController()
    const cancel = () => controller.abort()
    if (!keepRunning) res.once("close", cancel)
    try {
      if (!req.is("application/json") && mutation) {
        res.status(415).json({ message: "Send the request as JSON." })
        return
      }
      await handler(
        resourceId,
        AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)]),
        req,
        res,
        next
      )
    } catch (error) {
      if (res.destroyed) return
      if (error instanceof AgentRequestError) {
        res.status(error.status).json({ message: error.message })
      } else {
        console.error(
          "XHS Assistant request failed",
          error instanceof Error ? error.name : "UnknownError"
        )
        res.status(502).json({ message: unavailableMessage })
      }
    } finally {
      res.off("close", cancel)
      if (mutation) activeRequests.delete(resourceId)
    }
  }
}

agentRouter.use(requireSession)

agentRouter.put("/invitation-settings", async (req, res, next) => {
  try {
    const parsed = parseDto(invitationSettingsSchema, req.body)
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.message })
      return
    }

    const defaultJoinerIds = parsed.data
    if (!(await saveAgentDefaultJoiners(defaultJoinerIds))) {
      res
        .status(404)
        .json({
          message: "One or more selected joiners are no longer available.",
        })
      return
    }

    res.json({ defaultJoinerIds, defaultJoinerId: defaultJoinerIds[0] ?? null })
  } catch (error) {
    next(error)
  }
})

agentRouter.get(
  "/chat",
  handleAgentRequest(async (resourceId, signal, _req, res) => {
    res.json(await readChat(resourceId, signal))
  })
)

agentRouter.post(
  "/chat",
  handleAgentRequest(
    async (resourceId, signal, req, res) => {
      const parsed = parseDto(chatSchema, req.body)
      if (!parsed.ok) {
        res.status(400).json({ message: parsed.message })
        return
      }
      await relayStream(
        res,
        await openChat(resourceId, parsed.data.message, signal)
      )
    },
    { mutation: true, timeout: 120_000 }
  )
)

agentRouter.post(
  "/approval",
  handleAgentRequest(
    async (resourceId, signal, req, res) => {
      const parsed = parseDto(approvalSchema, req.body)
      if (!parsed.ok) {
        res.status(400).json({ message: parsed.message })
        return
      }
      await relayStream(
        res,
        await decideApproval(resourceId, parsed.data, signal)
      )
    },
    { mutation: true, keepRunning: true, timeout: 120_000 }
  )
)

agentRouter.post(
  "/session",
  handleAgentRequest(
    async (resourceId, signal, req, res) => {
      const parsed = parseDto(resetSchema, req.body)
      if (!parsed.ok) {
        res.status(400).json({ message: parsed.message })
        return
      }
      res.json(await resetChat(resourceId, signal))
    },
    { mutation: true, keepRunning: true }
  )
)

export { agentRouter }
