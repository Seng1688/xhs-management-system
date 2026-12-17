export type AgentToolActivity = {
  id: string
  role: "tool"
  name: string
  status: "running" | "completed" | "failed" | "awaiting-approval" | "declined"
  input?: Record<string, unknown>
  output?: Record<string, unknown>
}

type AgentMessage = {
  id: string
  role: "user" | "assistant"
  text: string
  elapsedMs?: number
}

export const invitationFields = {
  shopName: "Shop name",
  visitType: "Visit type",
  status: "Status",
  visitDatetime: "Visit date and time",
  address: "Address",
  compensation: "Compensation",
  contactName: "Contact name",
  contactNumber: "Contact number",
  contactRole: "Contact role",
  remarks: "Remarks",
  rawTextBackup: "Original invitation text",
} as const

export type AgentApproval = {
  runId: string
  toolCallId: string
  invitation: Partial<Record<keyof typeof invitationFields, string | null>>
  joiners?: string[]
  update?: { invitationId: string; shopName?: string; visitDatetime?: string }
}

export type ChatState = {
  messages: (AgentMessage | AgentToolActivity)[]
  approvals: AgentApproval[]
}

type InvitationResult =
  | { outcome: "created" | "updated"; invitationId: string }
  | { outcome: "rejected" | "unconfirmed"; message: string }

export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool"; activity: AgentToolActivity }
  | { type: "approval"; approval: AgentApproval }
  | { type: "invitation-result"; result: InvitationResult }
  | { type: "error"; message: string }
  | { type: "done" }

function postJson(body: object, signal: AbortSignal): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  }
}

async function checkResponse(response: Response) {
  if (response.ok) return
  const payload: { message?: string } | undefined = await response
    .json()
    .catch(() => undefined)
  throw new Error(payload?.message ?? "Unable to connect to XHS Assistant.")
}

export async function loadChat(signal: AbortSignal): Promise<ChatState> {
  const response = await fetch("/api/agent/chat", { cache: "no-store", signal })
  await checkResponse(response)
  return response.json()
}

export async function refreshSession(signal: AbortSignal): Promise<ChatState> {
  const response = await fetch("/api/agent/session", postJson({}, signal))
  await checkResponse(response)
  return response.json()
}

export async function streamAgent(
  path: "chat" | "approval",
  body:
    | { message: string }
    | { runId: string; toolCallId: string; decision: "approve" | "decline" },
  signal: AbortSignal,
  onEvent: (event: AgentEvent) => void
) {
  const startedAt = performance.now()
  const response = await fetch(`/api/agent/${path}`, postJson(body, signal))
  await checkResponse(response)
  if (!response.body) throw new Error("The assistant did not return a stream.")

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done)
        throw new Error(
          "The stream disconnected. Reload the chat to check the outcome."
        )
      buffer += value

      let boundary = buffer.indexOf("\n\n")
      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        boundary = buffer.indexOf("\n\n")
        if (!frame.startsWith("data: ")) continue

        const event = JSON.parse(frame.slice(6)) as AgentEvent
        if (event.type === "error") throw new Error(event.message)
        if (event.type === "done") return performance.now() - startedAt
        onEvent(event)
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}
