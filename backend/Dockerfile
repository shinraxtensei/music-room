# syntax=docker/dockerfile:1

ARG NODE_VERSION=26.14.0
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app

# All dependencies
FROM base AS deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# Dev: source is bind-mounted by compose.dev.yaml
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# Build
FROM deps AS build
COPY . .
# MUS-5: prisma generate
RUN npm run build

# Runtime dependencies only
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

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
