import { desc, eq, sql } from "drizzle-orm"
import { AzureOpenAI } from "openai"
import { randomUUID } from "node:crypto"

import { db } from "../../db/client.js"
import { aiAnalysisLogs } from "../../db/schema/index.js"
import { invitationDraftSchema, type AnalyzeInvitationDto } from "./ai.dto.js"

type AiInvitationDraft = {
  confidence: Record<string, number>
  draft: Record<string, unknown>
}

type AnalyzeInvitationResult = AiInvitationDraft & {
  generationIndex: number
  sessionId: string
}

async function analyzeInvitation({
  additionalPrompt,
  currentDraft,
  rawText,
  sessionId = randomUUID(),
}: AnalyzeInvitationDto): Promise<AnalyzeInvitationResult> {
  const history = await db
    .select({
      additionalPrompt: aiAnalysisLogs.additionalPrompt,
      generationIndex: aiAnalysisLogs.generationIndex,
      responsePayload: sql<AiInvitationDraft>`jsonb_build_object(
        'draft', ${aiAnalysisLogs.responsePayload}->'draft',
        'confidence', ${aiAnalysisLogs.responsePayload}->'confidence'
      )`,
    })
    .from(aiAnalysisLogs)
    .where(eq(aiAnalysisLogs.sessionId, sessionId))
    .orderBy(desc(aiAnalysisLogs.generationIndex))
    .limit(5)

  const generationIndex =
    (history[0]?.generationIndex ? history[0].generationIndex : 0) + 1

  const requestPayload = {
    additionalPrompt,
    currentDraft,
    history: [...history].reverse(),
    rawText,
  }

  const responsePayload = await callInvitationLlm(requestPayload)
  await db.insert(aiAnalysisLogs).values({
    additionalPrompt,
    generationIndex,
    rawText,
    requestPayload,
    responsePayload,
    sessionId,
  })

  return {
    ...responsePayload,
    generationIndex,
    sessionId,
  }
}

async function callInvitationLlm(
  requestPayload: Record<string, unknown>
): Promise<AiInvitationDraft> {
  const apiKey = process.env.AZURE_OPENAI_API_KEY
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION
  const deployment = process.env.AZURE_OPENAI_CHAT_DEPLOYMENT

  if (!apiKey || !endpoint || !apiVersion || !deployment) {
    throw new Error(
      "AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_VERSION, and AZURE_OPENAI_CHAT_DEPLOYMENT are required for AI generation."
    )
  }

  const client = new AzureOpenAI({
    apiKey,
    apiVersion,
    deployment,
    endpoint,
  })

  const response = await client.chat.completions.create({
    messages: [
      {
        content: [
          "You are a precise assistant that extracts XHS creator collaboration invitations.",
          "Return only data that matches the provided JSON schema.",
        ].join(" "),
        role: "system",
      },
      {
        content: buildPrompt(requestPayload),
        role: "user",
      },
    ],
    model: deployment,
    response_format: {
      json_schema: {
        name: "invitation_draft",
        schema: invitationDraftSchema,
        strict: true,
      },
      type: "json_schema",
    },
  })

  const outputText = response.choices[0]?.message.content

  if (!outputText) {
    throw new Error("AI response did not include structured output.")
  }

  return normalizeAiDraft(JSON.parse(outputText) as AiInvitationDraft)
}

function buildPrompt(requestPayload: Record<string, unknown>) {
  return [
    "Extract a creator collaboration invitation into the JSON schema.",
    "Use null when data is unknown. Do not invent facts.",
    "For remarks and compensation, keep content simple, short, precise, and in point form.",
    "For compensation , use format <compensation 1> + <compensation 2> + ... if multiple compensation types are provided., use `x number of pax` if the compensation is per person.",
    "Format remarks exactly as two sections: `Pre-visit\n<short bullet points or blank>\n\nPost-visit\n<short bullet points or blank>`.",
    "Under Pre-visit, include all before-visit notes the XHS blogger should know.",
    "Pre-visit examples: visit instructions, recommended time interval to visit, pax limitations, signature food or recommended menu items, and any other before-visit instructions.",
    "Under Post-visit, include actions required by the shop owner or collaboration contact after the visit.",
    "Post-visit examples: Google review, IG story, required post, caption/review approval before posting, specified tags or mentions, posting deadlines, and any additional action to perform.",
    "If regeneration history is provided, improve the previous draft using the additional prompt.",
    "Preferred to write in Simplified Chinese, but if the raw text is in English, write in English.",
    `Request payload:\n${JSON.stringify(requestPayload, null, 2)}`,
  ].join("\n\n")
}

function normalizeAiDraft(payload: AiInvitationDraft): AiInvitationDraft {
  return {
    confidence: payload.confidence ?? {},
    draft: {
      ...payload.draft,
      rawTextBackup:
        typeof payload.draft.rawTextBackup === "string"
          ? payload.draft.rawTextBackup
          : null,
    },
  }
}

export { analyzeInvitation }
