# One image per service: `docker build --target web` and `--target backend`.
# The Node major matches .node-version; pnpm comes from "packageManager".
FROM node:24-slim AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build && pnpm build:migrate

FROM base AS production-dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:24-slim AS web
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --chown=node:node package.json next.config.ts ./
USER node
CMD ["node_modules/.bin/next", "start"]

# The gateway answers on the port the platform gives; the worker listens on
# its own port and reaches the gateway on the loopback address. The migration
# job runs the same image with `node dist/migrate.mjs`.
FROM node:24-slim AS backend
ENV NODE_ENV=production
WORKDIR /app
# the Google clients read files beside their code, so they stay outside the bundle
COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/drizzle/migrations ./drizzle/migrations
USER node
CMD ["sh", "-c", "PORT=4001 GATEWAY_URL=http://127.0.0.1:$PORT node dist/worker/main.mjs & exec node dist/gateway/main.mjs"]
