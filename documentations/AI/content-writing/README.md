# Content writing

**Entry point** · Content → **AI Generate**

1. The app prepares a draft record for the invitation. Submitting an overview calls `POST /content/:contentId/ai-sessions`. The API saves the overview, first message, and a copy of the current writing settings.
2. Azure OpenAI returns a title, body, tags, and a short summary of changes. The API stores the generated result in `content_ai_messages` and returns the session and its messages.
3. A follow-up calls `POST /content/ai-sessions/:sessionId/messages`. The API sends the saved settings, overview, chat history, and last generated draft to the model so it can revise the post.
4. Saving a generated draft calls `PATCH /content/:contentId` to update the `contents` record. The writing session and chat stay in `content_ai_sessions` and `content_ai_messages`.

**Where to make changes** · Use **Assistant settings** for language, tone, word limits, banned words, or output instructions. Existing sessions keep the settings they started with. The prompt and required response fields are defined in the content service.

**Check locally** · Generate a draft, ask for a shorter title, then save. Reopen the editor and confirm the saved title.

**Code** · [Content page](../../../apps/web/components/content/content-page.tsx) · [API routes](../../../apps/api/src/modules/content/content.routes.ts) · [Content service](../../../apps/api/src/modules/content/content.service.ts)
