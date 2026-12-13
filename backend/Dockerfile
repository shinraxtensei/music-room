# syntax=docker/dockerfile:1

ARG NODE_VERSION=26.14.0
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app

# All dependencies
FROM base AS deps
ENV CHECKPOINT_DISABLE=1
# postinstall runs prisma generate, which needs the schema
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma/schema.prisma ./prisma/
RUN --mount=type=cache,target=/root/.npm npm ci

# Dev: source is bind-mounted by compose.dev.yaml
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
RUN npm run prisma:generate
EXPOSE 3000
# The bind mount hides the client built into the image
CMD ["sh", "-c", "npm run prisma:generate && npm run start:dev"]

# Build
FROM deps AS build
COPY . .
RUN npm run prisma:generate && npm run build

# Runtime dependencies only
FROM base AS prod-deps
COPY package.json package-lock.json ./
# The Prisma CLI is also an optional peer of the client, so omitting dev alone keeps it.
# No scripts: postinstall needs that CLI.
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --omit=optional --ignore-scripts

# Prod
FROM base AS prod
ENV NODE_ENV=production
# Needed at runtime for "type": "module"
COPY --chown=node:node package.json ./
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main"]
