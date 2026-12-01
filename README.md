# XHS Management System

Manage Xiaohongshu (XHS) shop invitations, visit schedules, participants, and post drafts in one place.

## Architecture

```mermaid
flowchart TD
    Browser["Browser"] -->|"/api requests"| Web["Next.js website"]
    Web -->|"Local"| API["Express API · port 4000"]
    Web -->|"Production HTTPS"| Nginx["Nginx on the server"]
    Nginx -->|"Forwards to port 4000"| API
    API -->|"Reads and saves app data"| DB[("PostgreSQL")]
    API -->|"Starts workflows"| N8N["n8n"]
    API -->|"Helps write drafts"| AI["Azure OpenAI"]
```

The browser sends API requests to the website's own address, so sign-in cookies stay on the same domain. The API uses n8n for visit briefings, reminders, PDF uploads, and shop suggestions. Direct shop search uses OpenStreetMap's Nominatim service.

## Local and production connections

| Connection | Local | Production |
| --- | --- | --- |
| Website to API | `http://localhost:3000/api` → `http://localhost:4000` | Vercel `/api` → `https://<api-host>/api` on Nginx → Express on port 4000 |
| API to PostgreSQL | `DATABASE_URL` points to local PostgreSQL on port 5432 | `DATABASE_URL` points to the production PostgreSQL database |
| API to n8n | `N8N_WEBHOOK_URL=http://localhost:5678/webhook/` | `N8N_WEBHOOK_URL=https://<n8n-host>/webhook/` |

Keep the trailing slash on `N8N_WEBHOOK_URL`. Set `N8N_AUTH` to the key expected by the workflows. The target n8n instance needs active workflows for the features you use.

## Run locally

1. Use Node.js 22.13 or newer and pnpm 10.33.4. Run `pnpm install` from the repo root.
2. Copy [the web example](apps/web/.env.example) to `apps/web/.env.local` and [the API example](apps/api/.env.example) to `apps/api/.env`. In the API file, set `PORT=4000`, `CORS_ORIGIN=http://localhost:3000`, `DATABASE_URL`, and `AUTH_SESSION_SECRET`.
3. Start PostgreSQL. To use [Docker Compose](docker-compose.yml), make sure its named volumes exist, then run `docker compose up -d postgres`. For local workflows, fill in the `N8N_LOCAL_DB_*` settings from [the root example](.env.example) in a root `.env` file, use `postgres` as the database host, and run `docker compose up -d n8n`.
4. Run `pnpm --filter api db:migrate` after setting up PostgreSQL. Then use `./dev.sh` to start PostgreSQL, the API, and the frontend with Webpack. Use `./dev.sh n8n` to start n8n too. Open `http://localhost:3000`. Sign-in requires an existing user in the database. Press Ctrl+C to stop the API and frontend. The Docker containers stay running.

### Agent chat

Start `xhs-agent` with its Azure settings and `XHS_AGENT_DATABASE_URL` configured. The management API uses `MASTRA_BASE_URL` (default `http://127.0.0.1:4112`) to reach Mastra. Open **Agent** in the sidebar to chat and review invitation drafts. **Refresh session** starts an empty conversation.

## Production setup

- On Vercel, set `NEXT_PUBLIC_API_URL=/api` and `API_PROXY_URL=https://<api-host>/api` before building the website.
- On the API server, use Nginx `location /api/` with `proxy_pass http://127.0.0.1:4000/;`. The trailing slash forwards `/api/auth/login` as `/auth/login`.
- On the API, set `NODE_ENV=production`, `CORS_ORIGIN` to the website's address, a stable `AUTH_SESSION_SECRET`, and the production database and integration settings. Apply database migrations separately. See the [API Docker guide](apps/api/README.md) for the build and run commands.
- For Agent chat, set `MASTRA_BASE_URL` to a private address reachable by the API and allow streaming through the proxy. Mastra should be reachable only by trusted services.
- Verify the API and database through the website at `/api/health` and `/api/health/db`.
