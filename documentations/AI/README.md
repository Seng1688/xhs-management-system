# AI implementation guides

| Feature | Starts from | Model provider |
| --- | --- | --- |
| [Invitation analysis](invitation-analysis/) | Invitations → Add invitation → AI Generate | Azure OpenAI |
| [Content writing](content-writing/) | Edit invitation → Content → AI Generate | Azure OpenAI |

## Setup

- For Azure OpenAI, set `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_VERSION`, and `AZURE_OPENAI_CHAT_DEPLOYMENT` on the API. Use a deployment that supports JSON schema responses. Start with the [API environment example](../../apps/api/.env.example).

The routes in these guides are Express paths. When calling them through the website, add the `/api` prefix.
