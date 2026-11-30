# Visit preparation

**Entry point** · Dashboard → Today’s or tomorrow’s visits → **AI visit prep**

1. The dashboard calls `POST /ai/invitations/:invitationId/visit-prep-briefing`. The API reads the invitation and participants from PostgreSQL and sends them to the n8n `xhs-ai-visit-prep-briefing` webhook.
2. The workflow prepares a prompt for Google Gemini. It asks for a visit summary, checklist, questions to ask, post ideas, participant coordination, and missing details.
3. n8n returns the briefing as HTML. The dashboard shows it in a sandboxed iframe. The briefing is generated on request and displayed in the modal.

**Where to make changes** · Edit the briefing instructions in the workflow’s `Normalize Visit Payload` node. The API uses `N8N_SHOP_SEARCH_TIMEOUT_MS` for this call and defaults to 60 seconds when the value is unset or invalid.

**Check locally** · Open **AI visit prep** for a scheduled visit. To test the n8n connection with sample data, call `POST /ai/workflows/visit-prep/test`.

**Code** · [Dashboard](../../../apps/web/components/dashboard/dashboard-page.tsx) · [API service](../../../apps/api/src/modules/ai/ai.service.ts) · [n8n workflow](../../../workflows/local-n8n/ai-visit-prep-briefing.workflow.ts)
