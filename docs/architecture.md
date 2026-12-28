# MediaLibrary architecture

## Scope and decisions

A private personal library for films, games and books. One entry represents a title/volume, with independent ownership, consumption status and shopping intent. Series are grouped by category and normalized series name; known numbered gaps and explicitly unowned volumes remain visible. Manual entry is the initial workflow; no external catalogue or account management.

## Frontend

Angular 22 with strict TypeScript and template checking, standalone components, lazy route entries, signals for local/derived state and HttpClient for API access. Organize by feature; keep reusable presentation components small, separate data access and pure domain transformations. Prefer inject(), typed inputs/outputs and built-in @if/@for. The shell owns navigation/theme, the library feature owns editing, filtering and series views. Follow [Angular style guide](https://angular.dev/style-guide), [signals](https://angular.dev/guide/signals) and [version compatibility](https://angular.dev/reference/versions). Raven is the shared source of design tokens, theme and reusable components.

## Backend

Node.js 24 REST API and PostgreSQL. Validation at the API boundary, parameterized queries, database constraints, persistent Docker volume. Serve the built SPA via Nginx with same-origin /api proxy. No application authentication in this MVP: expose to loopback only by default; use an authenticated reverse proxy before network access.

## Implementation and verification plan

1. Implement schema, API CRUD and test validation plus persistence.
2. Integrate Raven and establish application shell and navigation.
3. Build library views, editor, backlog, wishlist and series summaries.
4. Run production build, unit/API tests and browser smoke tests; provide Compose and CI.
