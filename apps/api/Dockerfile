FROM node:22-bookworm-slim AS build

WORKDIR /workspace
RUN npm install --global pnpm@10.33.4

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/typescript-config/ ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
COPY apps/api/package.json ./apps/api/package.json
RUN pnpm --filter api... install --frozen-lockfile

COPY apps/api/tsconfig.json ./apps/api/tsconfig.json
COPY apps/api/src/ ./apps/api/src/
COPY apps/api/assets/ ./apps/api/assets/
RUN pnpm --filter api build \
    && pnpm --filter api deploy --legacy --prod /out

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production
ENV PORT=4000
WORKDIR /app

COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /workspace/apps/api/dist ./dist
COPY --from=build --chown=node:node /workspace/apps/api/assets ./assets
RUN mkdir -p uploads/profile && chown -R node:node uploads

USER node
EXPOSE 4000
CMD ["node", "dist/server.js"]
