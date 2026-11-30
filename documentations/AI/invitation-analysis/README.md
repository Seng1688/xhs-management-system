# Invitation analysis

**Entry point** · Invitations → Add invitation → **AI Generate**

1. The form sends `rawText` to `POST /ai/invitations/analyze`. For another attempt, it can also send `sessionId`, `additionalPrompt`, and `currentDraft`.
2. `analyzeInvitation` loads up to five previous attempts for that session. It sends the text, draft, and history to Azure OpenAI. The model returns invitation fields, a confidence score for each field, and an optional shop search description.
3. If a shop description is available, the API calls the n8n `shop-search` webhook with the draft, original text, and description. The app shows any returned candidates for review. If the lookup fails, the invitation draft still returns. The `shop-search` workflow definition is absent from this repository.
4. The API logs each successful analysis in `ai_analysis_logs`. The form fills in the draft for review. Saving the invitation links that session’s logs to the new invitation.

**Check locally** · Paste a sample invitation, generate a draft, then regenerate with a correction. Check the form fields and confirm the logs link to the invitation after saving.

**Code** · [Invitation form](../../../apps/web/components/invitations/invitation-form.tsx) · [API service and prompt](../../../apps/api/src/modules/ai/ai.service.ts) · [Response schema](../../../apps/api/src/modules/ai/ai.dto.ts) · [Shop lookup](../../../apps/api/src/modules/shop-enrichment/shop-enrichment.service.ts)
