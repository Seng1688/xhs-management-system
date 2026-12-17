import { invitationApprovalShape } from "./agent.dto.js"

const invitationFields = Object.keys(invitationApprovalShape).filter(
  (field) => field !== "rawTextBackup"
)

const toolFields = {
  skill: { input: ["name"], output: [] },
  getJoiners: { input: [], output: ["outcome", "joiners", "message"] },
  listInvitations: {
    input: [
      "startDate", "endDate", "shopName", "status", "visitType", "joinerId", "offset",
    ],
    output: ["outcome", "returnedCount", "nextOffset", "message"],
  },
  findInvitations: {
    input: ["shopName"],
    output: ["outcome", "totalMatches", "message"],
  },
  prepareInvitation: { input: invitationFields, output: ["outcome", "fields"] },
  createInvitation: {
    input: invitationFields,
    output: ["outcome", "invitationId", "message"],
  },
  updateInvitation: {
    input: ["invitationId"],
    output: ["outcome", "invitationId", "message"],
  },
}

type ToolStatus =
  | "running"
  | "completed"
  | "failed"
  | "awaiting-approval"
  | "declined"

type ToolActivity = {
  id: string
  role: "tool"
  name: string
  status: ToolStatus
  input?: Record<string, unknown>
  output?: Record<string, unknown>
}

type ChatEntry =
  | ToolActivity
  | { id: string; role: "user" | "assistant"; text: string }

function pickFields(value: unknown, fields: string[]) {
  if (!value || typeof value !== "object") return undefined
  const data = value as Record<string, unknown>
  const entries = fields
    .filter((field) => Object.hasOwn(data, field))
    .map((field) => [field, data[field]])
  return entries.length ? Object.fromEntries(entries) : undefined
}

function toolActivity(
  {
    toolName,
    toolCallId,
    args,
    result,
  }: { toolName: string; toolCallId: string; args?: unknown; result?: unknown },
  status: ToolStatus
): ToolActivity | undefined {
  if (!Object.hasOwn(toolFields, toolName)) return undefined
  const fields = toolFields[toolName as keyof typeof toolFields]
  const input = pickFields(args, fields.input)
  // Skill contents and raw tool errors are internal to the agent.
  const output = pickFields(result, fields.output)
  const failed = ["unavailable", "rejected", "unconfirmed"].some(
    (outcome) => outcome === output?.outcome
  )
  return {
    id: `tool:${toolCallId}`,
    role: "tool",
    name: toolName,
    status: status === "completed" && failed ? "failed" : status,
    ...(input && { input }),
    ...(output && { output }),
  }
}

export { toolActivity, type ChatEntry, type ToolActivity }
