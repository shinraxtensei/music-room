# Music Room

Music Room is a mobile, connected and collaborative music app built for the 42 School project of the same name.
People gathered at an event vote live on the next track, friends edit playlists together in real time, and a user can delegate music control to a friend's device.
The back end is the single source of truth; the mobile app is a remote control for it.

## Repository layout

```
music-room/
├── backend/      NestJS + TypeScript API (PostgreSQL/Prisma, Redis, Socket.io)
├── mobile/       Flutter app, Android first
├── web/          Optional responsive web client (bonus only)
├── load-tests/   Load-test scripts and results for the ramp-up requirement
└── docs/
    └── adr/      Architecture decision records
```

## Setup

> Full setup (Docker Compose + Makefile) is completed in MUS-3.

For now: copy `.env.example` to `.env`.

```sh
cp .env.example .env
```

## Running with Docker

Defense setup (production image):

```sh
docker compose up -d --build
```

Dev setup (source mounted, hot reload):

```sh
docker compose -f compose.yaml -f compose.dev.yaml up --build
```

Stop with `docker compose down` (keeps the database volume) or `docker compose down -v` (wipes it).
In dev, pass the same `-f` flags to `down`.

| What       | URL                     |
| ---------- | ----------------------- |
| API        | http://localhost:3000   |
| Mailpit UI | http://localhost:8025   |

Ports come from `API_PORT` and `MAILPIT_UI_PORT` in `.env`.
Postgres and Redis publish no port and sit on an internal Docker network: only the API can reach them.

API docs: http://localhost:3000/api/docs (JSON at `/api/docs-json`). Health: `/api/v1/health`.

Tests: unit tests run on the host with `npm test` in `backend/`. The e2e tests need Postgres and Redis, so they run in the dev container:

```sh
docker compose -f compose.yaml -f compose.dev.yaml run --rm --build api npm run test:e2e
```

Database: the `migrate` service applies migrations and the seed before the API starts. To write a new migration after editing `backend/prisma/schema.prisma`:

```sh
docker compose -f compose.yaml -f compose.dev.yaml run --rm api npm run db:migrate:dev -- --name <change>
```

## Conventions

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`. The scope is the domain (`platform`, `identity`, `track-vote`, `playlist`, `delegation`), e.g. `feat(playlist): reorder tracks`.
- **Branches** are named `<type>/mus-<n>-<short-description>`, e.g. `chore/mus-1-monorepo-layout`.
- **Every change** reaches `main` through a pull request with green CI and one review.
- **Secrets** live only in `.env`, which is git-ignored. Never commit credentials.

## Docs

- Subject and correction sheet: on the 42 intranet
- [`docs/api-conventions.md`](docs/api-conventions.md): URLs, errors, pagination, IDs, headers
- [`docs/adr/`](docs/adr/): architecture decision records
- `docs/prd.md`: product requirements (added in MUS-10)
