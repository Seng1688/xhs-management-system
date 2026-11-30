# Database design

The app uses PostgreSQL. `invitations` is the main table for shop visits. Participants, post drafts, reminders, and AI activity link back to it.

## Tables

| Table | What it stores |
| --- | --- |
| `invitations` | Shop name, address, contact details, visit type, status, optional visit date and time, compensation, notes, and the original invitation text. |
| `joiner` | Participants, with a name, a unique email address, and a reminder email preference (`send_email`, on by default). |
| `invitation_joiners` | Links invitations to participants. An invitation can have many participants, and a participant can join many invitations. Each pair can appear once. |
| `invitation_reminder_logs` | Records when reminders were sent. The invitation, reminder type, and visit date must be unique as a group. |
| `contents` | The post draft for an invitation, with a title, body, and tags. Each invitation can have one draft. |
| `content_ai_sessions` | AI writing sessions linked to both the draft and its invitation. Each session saves an overview and a copy of the assistant settings used at the time. |
| `content_ai_messages` | User and assistant messages within a writing session, with optional generated draft text, tags, and a summary of changes. |
| `content_assistant_settings` | Writing defaults such as language, tone, word limits, banned words, and the prompt. The app uses the row with ID `default`. |
| `ai_analysis_logs` | Original text, prompts, and request and response data from AI invitation analysis. Attempts are grouped by `session_id` and can be linked to an invitation after it is saved. |
| `users` | App sign-in accounts, with a unique username and a password. |

## What happens when a record is deleted

- Deleting an invitation removes its participant links, reminder logs, draft, and AI writing sessions. The analysis logs are kept with their invitation link cleared.
- Deleting a participant removes their links to invitations. Deleting a draft removes its AI writing sessions. Deleting a writing session removes its messages.

The table definitions and SQL changes are in the [Drizzle schema](../../apps/api/src/db/schema/) and [migrations](../../apps/api/drizzle/).
