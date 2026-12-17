# API Docker image

Run these commands from the repository root (the build needs the pnpm workspace):

```sh
docker build -f apps/api/Dockerfile -t xhs-api:latest .
docker run --rm --name xhs-api -p 4000:4000 \
  --env-file apps/api/.env \
  --mount type=volume,source=xhs-api-uploads,target=/app/uploads \
  xhs-api:latest
```

Create `apps/api/.env` using `.env.example`. Set `PORT=4000`, `DATABASE_URL`,
`AUTH_SESSION_SECRET`, and `CORS_ORIGIN` for your deployment, plus any integration
settings you use. The database must be reachable from the container; `localhost`
refers to the container itself. On Docker Desktop, use `host.docker.internal` to
reach a database on the host.

The image runs as the `node` user and contains compiled code and production
dependencies. Environment files and existing uploads are excluded. The volume
preserves new uploads across container replacements. Existing profile images
must be copied into the volume separately. Apply database migrations separately;
the image does not run them on startup.

Check the running API with `curl http://localhost:4000/health`; use `/health/db`
to check its database connection.

## Send email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in
`apps/api/.env` for local use or pass them into the API container in production.
`SMTP_FROM` is the sender address authorized by your provider. Port 587 uses
STARTTLS and port 465 uses TLS from the start. Leave both credentials empty
when using a relay that accepts unauthenticated TLS connections.

From the workspace root, send a test message to an address you control.

```sh
pnpm --filter api email:send you@example.com "XHS email test" "Hello from XHS."
```

Inside the API container, run the compiled command with the same arguments.

```sh
node dist/modules/email/email.cli.js you@example.com "XHS email test" "Hello from XHS."
```

API modules can call `sendEmail({ to, subject, text })` and can include `html`
alongside the plain-text body. A successful call returns the message ID after
the server accepts it.

Apply the database migrations to use **Settings → Invitation emails**. In
production, set `AUTH_SESSION_SECRET` on the API. The global switch controls
invitation email sending. When enabled, use the joiner list to save each
person's email preference. **Send test email** uses `SMTP_FROM` as the sender
and is available whenever SMTP is configured.

In **Reminder schedule**, enter the number of calendar days before the visit
and the time to send in Malaysia time. The API checks once a minute while the
global switch is on. A new schedule starts when saved or when sending is
enabled again. If the API is down at the scheduled time, it can catch up
before the visit starts. It records SMTP acceptance per joiner and visit time.
For new or changed visits, save them while signed in or approve them through
the XHS Agent with the updated `xhs-agent` service.

## Publish the image

To publish later, replace `registry.example.com/team` with your private registry
and namespace:

```sh
docker tag xhs-api:latest registry.example.com/team/xhs-api:latest
docker login registry.example.com
docker push registry.example.com/team/xhs-api:latest
```

If your deployment host uses a different CPU architecture, build for that host,
for example with `docker build --platform linux/amd64 -f apps/api/Dockerfile -t xhs-api:latest .`.
