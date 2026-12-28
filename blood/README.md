# MediaLibrary — Blood experiment

A separate experimental frontend for MediaLibrary written in [Blood](https://github.com/anomalyco/blood), pinned to **0.0.25**. It does not replace the Angular frontend, the Fastify API, or the PostgreSQL schema.

## Run with Docker

From the repository root, using the existing `.env` and database:

```sh
docker compose -f compose.yaml -f blood/compose.yaml up --build -d
```

Open http://localhost:8081 for Blood and http://localhost:8080 for Angular. Both use the same data. The experimental Docker build currently targets Linux amd64 (emulated on ARM where supported). Change the Blood port with `BLOOD_PORT`. This is a local-only, pre-alpha experiment and is not intended for public deployment.

## Development

Read the upstream [Blood skill](https://github.com/anomalyco/blood/blob/v0.0.25/skills/blood/SKILL.md) and use the [0.0.25 release](https://github.com/anomalyco/blood/releases/tag/v0.0.25) (Clang 16+ and Node 24 required). Verify the release archive with upstream SHA256SUMS before extracting and place the compiler on PATH.

From the repository root:

```sh
npm ci --prefix frontend
cd blood
mkdir -p build
node scripts/templates.mjs
blood check
blood test --engine vm
blood lint
blood build -o build/renderer
bash scripts/assets.sh
API_URL=http://127.0.0.1:3000 node web/server.mjs
```

Run the existing API on port 3000 separately (or use Docker). Set `PORT` to change the experimental web listener and `API_URL` to point at the shared API.

## Architecture

- **Blood:** native server-side HTML renderer, typed JSON model, search/filter/sort, backlog, series/missing-volume calculation, editor, cards, and import screen. Each request sends a typed JSON snapshot to the compiled process via stdin and receives HTML on stdout. No JavaScript framework or Angular runtime is used.
- **Raven:** `raven.blood` is a small HTML component layer. The asset build consumes the same vendored Raven 0.3.0 CSS and font packages that Angular uses. The wrapper layout uses Raven tokens; light, dark and system themes share the same structure.
- **Web host:** a small Node standard-library HTTP adapter serves assets, forwards API calls, and invokes the native Blood renderer. It is intentionally not an application renderer.
- **Browser:** TypeScript is limited to browser events, form transport, theme preferences, and the existing framework-independent CSV parser (shared with Angular to preserve Goodreads/Steam/generic validation and duplicate handling).
- **Persistence:** existing Fastify API remains the authority for validation, page/hour progress calculations, imports, and PostgreSQL writes.

The native Blood `ui.web` canvas/WASM host and experimental Blood HTTP/TLS stack are not used; this approach retains accessible DOM controls and real Raven CSS without rewriting those facilities. It requires a separate renderer process for each page request, does full page navigations rather than Angular-style SPA updates, and uses ASCII case-folding for filtering.

## CSV

Use the same templates in the [root README](../README.md) for all three media types. Select Import CSV, paste or upload the CSV, preview, and import the valid new rows. This uses exactly the same CSV mapping and backend duplicate protection as the Angular frontend.

## Tests

After building and installing the backend dependencies (`npm ci --prefix backend` from the root), run `node scripts/smoke.mjs` from `blood/` for an isolated PGlite-backed API/renderer smoke test. It starts its own servers on 3000/8081; stop local instances on those ports first. Set `BROWSER_TEST=1` after installing Chromium with Playwright to also exercise the browser forms, theme, and CSV preview/import.

## Components and templates

The editable HTML lives in `templates/{shell,library,editor,import,raven}/`.
Each Blood component prepares typed data and calls a corresponding generated template
function. `node scripts/templates.mjs` compiles the HTML templates to Blood source
(`templates.generated.blood`, ignored by Git) before typechecking, tests or build.
Run it again after changing HTML. Ordinary `{{slot}}` placeholders are HTML-escaped
by default. Use `{{{slot}}}` only for already-rendered component fragments or fixed
attribute flags, never user-provided strings. No runtime templating dependency is needed.

CSS is organized by feature in `web/styles/` and loaded from `web/app.css`.
The original Raven CSS and fonts remain unchanged.
