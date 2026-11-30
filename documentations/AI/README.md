# AI implementation guides

| Feature | Starts from | Model provider |
| --- | --- | --- |
| [Invitation analysis](invitation-analysis/) | Invitations → Add invitation → AI Generate | Azure OpenAI |
| [Content writing](content-writing/) | Content → AI Generate | Azure OpenAI |
| [Visit preparation](visit-preparation/) | Dashboard → Today’s or tomorrow’s visits → AI visit prep | Google Gemini through n8n |
| [Link reader](link-reader/) | Two standalone n8n webhooks | Google Gemini through n8n |

## Setup

- For Azure OpenAI, set `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_VERSION`, and `AZURE_OPENAI_CHAT_DEPLOYMENT` on the API. Use a deployment that supports JSON schema responses. Start with the [API environment example](../../apps/api/.env.example).
- For the visit briefing and shop lookup, set `N8N_WEBHOOK_URL` on the API to the n8n webhook base, including the trailing slash. Use `http://localhost:5678/webhook/` for local n8n or the webhook base of the deployed instance. The API sends `N8N_AUTH` as `X-API-KEY`. Configure Google Gemini credentials in n8n for the workflows that use it.

The routes in these guides are Express paths. When calling them through the website, add the `/api` prefix.

The Content tab’s Gemini shortcut opens the external Gemini website. The PDF upload test route under `/ai` sends files to Google Drive through n8n.
