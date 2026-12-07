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
    ├── subject/  Project subject and correction sheet
    └── adr/      Architecture decision records
```

## Setup

> Full setup (Docker Compose + Makefile) is completed in MUS-3.

For now: copy `.env.example` to `.env`.

```sh
cp .env.example .env
```

## Conventions

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `ci:`. The scope is the domain (`platform`, `identity`, `track-vote`, `playlist`, `delegation`), e.g. `feat(playlist): reorder tracks`.
- **Branches** are named `<type>/mus-<n>-<short-description>`, e.g. `chore/mus-1-monorepo-layout`.
- **Every change** reaches `main` through a pull request with green CI and one review.
- **Secrets** live only in `.env`, which is git-ignored. Never commit credentials.

## Docs

- [`docs/subject/`](docs/subject/): project subject and correction sheet
- [`docs/adr/`](docs/adr/): architecture decision records
- `docs/prd.md`: product requirements (added in MUS-10)
