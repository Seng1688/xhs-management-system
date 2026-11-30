# Link reader

These two standalone n8n workflows have no caller in the website or API code. Both receive an HTTP or HTTPS `url` in a POST request and accept an optional `question`.

| Webhook path | How it works | Response |
| --- | --- | --- |
| `xhs-ai-link-reader` | Sends image URLs to Gemini. For other URLs, it fetches the page, prepares its text, and asks Gemini to read it. | `content` and a `mode` of `image` or `text`. |
| `xhs-ai-agentic-link-reader` | An experimental Gemini workflow that chooses an image, document, or webpage tool based on the URL. | `content` contains the agent’s output as text. The prompt asks for JSON text with the answer, confidence, and caveats. |

**Where to make changes** · In the standard reader, use the `Build AI Prompt` node for webpage instructions and the `Analyze Image With Gemini` node for images. In the experimental reader, use `Normalize Agentic Link Request` for instructions on choosing a tool.

**Check locally** · With Gemini credentials set in the target n8n instance, send a known webpage and an optional question to the active webhook. Check that the response includes `content`.

**Code** · [Standard workflow](../../../workflows/local-n8n/ai-link-reader.workflow.ts) · [Experimental workflow](../../../workflows/local-n8n/ai-agentic-link-reader.workflow.ts)
