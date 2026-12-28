# MediaLibrary

Personal, self-hosted catalogue for books, films and games.

- All media, category-specific collections and searchable backlog.
- Independent ownership, shopping list, status, progress and optional 1–5 star rating and notes. Book progress is calculated from total pages and pages read. Games use time played and optional estimated game length in hours; films use watch status only. Existing book/game percentages are retained until real page counts or playtime are entered.
- Series groups, owned volumes, known gaps and unowned entries.

## CSV import

Open **CSV import** to upload a CSV/TSV file or paste text. Choose Goodreads, Steam, or generic CSV (auto-detection is available). Review recognized fields, invalid rows, duplicates, and exclusions before saving. Existing titles are never overwritten; matching is case-insensitive by media type and title. Import up to 5,000 rows and 2 MB at a time.

### Copy-ready CSV templates

Select **Generic CSV** (or **Auto-detect**) and paste one of the following templates. The header is required; only `Title` must be filled in. The `Kind` column identifies the media type, so you can also combine all three types in a single CSV using the full header below.

#### Books

```csv
Title,Kind,Creator,Year,Genre,Format,Series,SeriesNumber,SeriesTotal,Pages,PagesRead,Status,Owned,Wishlist,Rating,Notes
The Fellowship of the Ring,book,J. R. R. Tolkien,1954,Fantasy,Hardcover,The Lord of the Rings,1,3,423,120,in_progress,true,false,,Enjoying it
The Two Towers,book,J. R. R. Tolkien,1954,Fantasy,Hardcover,The Lord of the Rings,2,3,352,0,planned,false,true,,
```

Goodreads: upload the original library export directly using **Goodreads export** or **Auto-detect**. Recognized fields include `Title`, `Author`, `Year Published`, `Number of Pages`, `Exclusive Shelf`, `My Rating`, `My Review`, `Binding` and `Owned Copies`. Book progress is calculated from total pages and pages read.

#### Films

```csv
Title,Kind,Creator,Year,Genre,Format,Series,SeriesNumber,SeriesTotal,Status,Owned,Wishlist,Rating,Notes
Arrival,film,Denis Villeneuve,2016,Science fiction,Blu-ray,,,,completed,true,false,5,Excellent
Example film,film,,,,,,,,planned,false,true,,
```

Films use watch status only; no progress percentage or duration is required.

#### Games

```csv
Title,Kind,Creator,Year,Genre,Format,Series,SeriesNumber,SeriesTotal,HoursPlayed,GameLengthHours,Status,Owned,Wishlist,Rating,Notes
Hollow Knight,game,Team Cherry,2017,Metroidvania,Steam,,,,24.5,40,in_progress,true,false,,
Outer Wilds,game,Mobius Digital,2019,Adventure,Steam,,,,12,25,in_progress,true,false,,
Stardew Valley,game,ConcernedApe,2016,Farming,Steam,,,,82.5,,in_progress,true,false,,
```

Steam: convert screenshots or copied game lists to CSV first (for example with an OCR tool or AI). Select **Steam / game library** and use the shorter format below. The importer assumes the games are owned.

```csv
Title,Hours Played,Game Length
Hollow Knight,24.5,40
Outer Wilds,12,25
Stardew Valley,82.5,
```

Playtime and estimated length are in hours, including decimal values. Leave the game length blank if unknown. Steam API exports with `playtime_forever` use minutes instead. Progress is calculated automatically when a length is available. Screenshots are not directly imported.

#### Mixed-media CSV

Use the full header to combine books, films and games in the same file. Leave fields that do not apply to a media type blank.

```csv
Title,Kind,Creator,Year,Status,Owned,Wishlist,Rating,Notes,Genre,Format,Series,SeriesNumber,SeriesTotal,Pages,PagesRead,HoursPlayed,GameLengthHours
```

| Field | Accepted values |
| --- | --- |
| `Kind` | `book`, `film`, `game` |
| `Status` | `planned`, `in_progress`, `completed`, `paused`, `abandoned` |
| `Owned`, `Wishlist` | `true` or `false` (also `yes`/`no`) |
| `Rating` | Whole number 1–5, or blank (unrated) |
| `Pages`, `PagesRead` | Whole numbers; pages read cannot exceed total pages |
| `HoursPlayed`, `GameLengthHours` | Nonnegative hours played; estimated length must be positive or blank |
| `SeriesNumber`, `SeriesTotal` | Positive whole numbers; require a series name |

Use double quotes around values containing commas, line breaks or quotes (escape a quote by doubling it).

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
