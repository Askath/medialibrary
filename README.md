# MediaLibrary

Personal, self-hosted catalogue for books, films and games.

- All media, category-specific collections and searchable backlog.
- Independent ownership, shopping list, status, progress and optional 1–5 star rating and notes. Book progress is calculated from total pages and pages read. Games use time played and optional estimated game length in hours; films use watch status only. Existing book/game percentages are retained until real page counts or playtime are entered.
- Series groups, owned volumes, known gaps and unowned entries.

## Run with Docker

Requires Docker and Docker Compose.

```sh
cp .env.example .env
# Replace POSTGRES_PASSWORD with a strong random URL-safe password.
docker compose up --build -d
```

Open http://localhost:8080. Data is persisted in the PostgreSQL named volume. Use `docker compose down` to stop without deleting data. Do **not** use `down -v` unless you intend to delete the database. Back up with `docker compose exec db pg_dump -U medialibrary medialibrary > library.sql`.

The app has no account authentication: by design the port is bound to localhost. Do not expose it publicly without an authenticated reverse proxy.

## Development

Requires Node.js 24.15+ (24.x). In `backend`, run `npm ci`, set `DATABASE_URL` to a development PostgreSQL database and run `npm start`. In `frontend`, run `npm ci && npm start`. The Angular development server proxies API requests to port 3000.

```sh
(cd backend && npm ci && npm test)
(cd frontend && npm ci && npm test && npm run build)
(cd frontend && npx playwright install chromium && npm run e2e)
```

E2E tests use a throwaway embedded PostgreSQL database, unless `E2E_BASE_URL` points to a running test deployment. Never run E2E tests against personal data.

## Architecture

Angular 22 with [Raven](https://github.com/Askath/raven) 0.3.0 and Tailwind CSS, Fastify on Node.js 24, PostgreSQL and Docker Compose. See [architecture and implementation scope](docs/architecture.md).
