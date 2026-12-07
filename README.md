# Music Room

[![CI](https://github.com/shinraxtensei/music-room/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shinraxtensei/music-room/actions/workflows/ci.yml)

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

Prerequisites:

- Docker Engine 24+ or Docker Desktop 4.25+, with Compose v2.20 or newer (`docker compose version`)
- `make` (the one shipped with macOS or any Linux distribution)
- Flutter, for the mobile app (MUS-7)

Node, npm and Prisma are not needed on the host: everything runs in containers.

```sh
git clone git@github.com:shinraxtensei/music-room.git
cd music-room
make env      # creates .env from .env.example
# fill in .env
make          # builds, migrates, starts, and waits until healthy
```

`make` refuses to start if `.env` is missing or a key from `.env.example` is empty, and names the keys.

When it returns:

| What | URL |
| --- | --- |
| API | http://localhost:3000/api/v1 |
| API docs | http://localhost:3000/api/docs (JSON at `/api/docs-json`) |
| Health | http://localhost:3000/api/v1/health |
| Mailpit | http://localhost:8025 |

Ports come from `API_PORT` and `MAILPIT_UI_PORT` in `.env`. Postgres and Redis publish no port and sit on an internal Docker network: only the API can reach them.

## Make targets

Run `make help` for the full list.

| Target | What it does |
| --- | --- |
| `make` / `make all` | Defense setup: production images, migrations and seed, waits until healthy |
| `make dev` | Dev setup in the foreground, source mounted, hot reload |
| `make test` | Unit then e2e tests in the dev container (e2e use a separate `_test` database) |
| `make logs` | Follow api logs; `make logs s=postgres` for another service |
| `make ps` | List the containers |
| `make migration name=<name>` | Write a migration after editing `backend/prisma/schema.prisma` |
| `make migrate` / `make seed` | Apply migrations and the seed / run the seed only |
| `make down` / `make clean` | Stop and remove containers, keep the database |
| `make fclean` | Also remove the database volume and the project's images |
| `make re` | `fclean`, then `all` |

Without `make`, the same setups are:

```sh
docker compose up -d --build --wait                              # defense
docker compose -f compose.yaml -f compose.dev.yaml up --build    # dev
docker compose down        # stop; add -v to wipe the database
```

## Conventions

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`. The scope is the domain (`platform`, `identity`, `track-vote`, `playlist`, `delegation`), e.g. `feat(playlist): reorder tracks`.
- **Branches** are named `<type>/mus-<n>-<short-description>`, e.g. `chore/mus-1-monorepo-layout`.
- **Every change** reaches `main` through a pull request with green CI and one review.
- **CI** (`.github/workflows/ci.yml`) runs on every pull request; it must be green before merging. `scripts/check-repo.sh` runs the same repository checks locally.
- **Secrets** live only in `.env`, which is git-ignored. Never commit credentials.

## Docs

- Subject and correction sheet: on the 42 intranet
- [`docs/api-conventions.md`](docs/api-conventions.md): URLs, errors, pagination, IDs, headers
- [`docs/adr/`](docs/adr/): architecture decision records
- `docs/prd.md`: product requirements (added in MUS-10)
