import type {
  ContactRole,
  InvitationInput,
  InvitationStatus,
  VisitType,
} from "@/lib/invitations"

type AiInvitationDraft = Partial<
  Omit<InvitationInput, "aiAnalysisSessionId" | "joinerIds">
> & {
  joinerNames?: string[]
}

type AnalyzeInvitationRequest = {
  additionalPrompt?: string
  currentDraft?: AiInvitationDraft
  rawText: string
  sessionId?: string
}

type AnalyzeInvitationResponse = {
  confidence: Record<string, number>
  draft: AiInvitationDraft
  generationIndex: number
  sessionId: string
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"

async function analyzeInvitation(input: AnalyzeInvitationRequest) {
  const response = await fetch(`${apiUrl}/ai/invitations/analyze`, {
    body: JSON.stringify(input),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  })

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }

  return (await response.json()) as AnalyzeInvitationResponse
}

async function getApiErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string }

    return payload.message ?? "Unable to generate invitation draft."
  } catch {
    return "Unable to generate invitation draft."
  }
}

export {
  analyzeInvitation,
  type AiInvitationDraft,
  type AnalyzeInvitationRequest,
  type AnalyzeInvitationResponse,
  type ContactRole,
  type InvitationStatus,
  type VisitType,
}
