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

To publish later, replace `registry.example.com/team` with your private registry
and namespace:

```sh
docker tag xhs-api:latest registry.example.com/team/xhs-api:latest
docker login registry.example.com
docker push registry.example.com/team/xhs-api:latest
```

If your deployment host uses a different CPU architecture, build for that host,
for example with `docker build --platform linux/amd64 -f apps/api/Dockerfile -t xhs-api:latest .`.
