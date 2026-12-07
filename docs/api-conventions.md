# API conventions

REST over HTTP with JSON bodies. The OpenAPI document is the contract: UI at `/api/docs`, JSON at `/api/docs-json`.

## URLs and versioning

- Every route lives under `/api/v1`. The version is in the URI; a breaking change gets `/api/v2` for the affected routes only.
- Resources are plural, kebab-case nouns. Nest sub-resources at most one level.
- Actions that are not CRUD are a verb sub-path with `POST`.

```
GET    /api/v1/events
POST   /api/v1/events
GET    /api/v1/events/{eventId}
PATCH  /api/v1/events/{eventId}
DELETE /api/v1/events/{eventId}
POST   /api/v1/events/{eventId}/votes
POST   /api/v1/playlists/{playlistId}/tracks/{trackId}/move
GET    /api/v1/health
```

## Methods and status codes

| Method | Success | Use |
|---|---|---|
| `GET` | 200 | read |
| `POST` | 201 (with the created resource), or 200/202 for actions | create, action |
| `PATCH` | 200 | partial update |
| `PUT` | 200 | full replace, rare |
| `DELETE` | 204 | delete |

Errors: 400 bad input, 401 not signed in, 403 not allowed, 404 not found (also for resources the caller may not see), 409 conflict, 429 rate limited, 503 dependency down.

## Bodies

- JSON, camelCase keys: `{ "displayName": "Lea", "isPublic": true }`.
- Every request body, query and path parameter is validated by a zod schema; the same schema produces the OpenAPI types.
- Unknown keys in a request body are rejected (`z.strictObject`) unless the endpoint says otherwise.
- Absent optional fields are omitted, not sent as `null`. `null` means "explicitly empty".

## IDs

- UUID v7 for every primary key, created by Postgres 18 with `uuidv7()`.
- In URLs and bodies they are lowercase strings: `0193b4c2-7f3e-7a51-9c1d-2f6e8a0b4c11`.
- Path parameters are named after the resource: `{eventId}`, not `{id}`.

## Timestamps

- ISO 8601 in UTC with a `Z` suffix: `2026-12-07T19:30:00.000Z`.
- Field names end in `At`: `createdAt`, `startsAt`, `votedAt`.

## Database

Prisma schema in `backend/prisma/schema.prisma`, migrations in `backend/prisma/migrations/`.

- Models are singular PascalCase, mapped to plural snake_case tables with `@@map`.
- Fields are camelCase, mapped to snake_case columns with `@map`.
- Primary keys: `@id @default(dbgenerated("uuidv7()")) @db.Uuid`.
- Timestamps: `@db.Timestamptz(3)`; `createdAt` defaults to `now()`.
- Schema changes only through migrations (`make migration name=<name>`). Never `db push`.
- The seed is idempotent: upsert, or check before creating.

```prisma
model Event {
  id        String   @id @default(dbgenerated("uuidv7()")) @db.Uuid
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  name      String
  @@map("events")
}
```

e2e tests use a separate database on the same server, named after the dev one with `_test` appended. It is created and migrated before the run, and every table except `_prisma_migrations` is truncated before each test file.

## Pagination

Every list endpoint is cursor-based.

```
GET /api/v1/events?limit=20&cursor=eyJpZCI6IjAxOTMifQ
```

```json
{ "items": [ ... ], "nextCursor": "eyJpZCI6IjAxOTRiIn0" }
```

- `limit`: 1 to 100, default 20.
- `cursor`: opaque string from the previous page; clients never build or parse it.
- `nextCursor` is `null` on the last page.
- Schemas: `cursorPageQuerySchema` and `cursorPageSchema(item)` in `backend/src/platform/http/pagination.ts`.

## Errors

Every error, from any layer, has this shape:

```json
{
  "statusCode": 404,
  "code": "EVENT_NOT_FOUND",
  "message": "Event not found",
  "details": [{ "field": "eventId", "message": "..." }],
  "path": "/api/v1/events/0193b4c2-...",
  "timestamp": "2026-12-07T19:30:00.000Z",
  "requestId": "6f1c2a9e-..."
}
```

- `code` is stable and machine-readable; clients branch on it, never on `message`.
- `details` is present only when there is something per field, e.g. validation.
- Unexpected errors return 500 `INTERNAL_ERROR` with a generic message; the real error is logged with the request id.
- Throw `AppException(status, ErrorCode.X, message, details?)`. All codes live in `backend/src/platform/http/error-codes.ts`; add domain codes there.

| Code | Status |
|---|---|
| `BAD_REQUEST` | 400 |
| `VALIDATION_FAILED` | 400 |
| `UNAUTHORIZED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `METHOD_NOT_ALLOWED` | 405 |
| `CONFLICT` | 409 |
| `PAYLOAD_TOO_LARGE` | 413 |
| `UNSUPPORTED_MEDIA_TYPE` | 415 |
| `TOO_MANY_REQUESTS` | 429 |
| `INTERNAL_ERROR` | 500 |
| `SERVICE_UNAVAILABLE` | 503 |

Domain codes are `<RESOURCE>_<PROBLEM>`: `EVENT_NOT_FOUND`, `PLAYLIST_TRACK_MOVED_CONCURRENTLY`.

## Headers

| Header | Direction | Meaning |
|---|---|---|
| `X-Request-Id` | both | Sent by the client, or created by the API when absent; echoed on every response and in every error. |
| `Authorization: Bearer <token>` | request | Access token (M1). |
| `X-Platform` | request | Client platform: `android`, `ios` or `web`. |
| `X-Device-Model` | request | Device model, e.g. `Pixel 8`. Up to 64 characters of letters, digits, space and `._-()+/`. |
| `X-App-Version` | request | App version, e.g. `0.1.0+12`. Same character rules as the device model. |

The mobile app sends the three client headers on every request and in the socket handshake. A missing header is logged as `unknown`, a value outside these rules as `invalid`.

### Request logging

Every HTTP request writes one line to stdout when the response is sent, context `Request`: JSON in production, readable text in dev.

- Fields: `requestId`, `method`, `route` (matched pattern, e.g. `/api/v1/events/:eventId`, or the path when nothing matched), `statusCode`, `durationMs`, `userId` (`null` before sign-in), `platform`, `deviceModel`, `appVersion`, `ip`.
- Level: `log` below 400, `warn` for 4xx, `error` for 5xx.
- Never logged: query strings, bodies, `Authorization`, cookies.
- Not logged: `/api/v1/health` and the `/api/docs` page and assets.
- Socket gateways call `clientInfoFrom(client.handshake.headers)` and log one line per event, context `Socket`, with the same fields plus `event`.
- `make logs-requests` follows these lines.

## Socket events

- Names are `domain:action`, kebab-case, past tense for things that happened: `playlist:track-moved`, `track-vote:vote-cast`, `delegation:control-granted`.
- Client commands are imperative: `playlist:move-track`.
- Payloads follow the same JSON rules as REST bodies, and errors use the same `code` values.
