import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { buildApp } from '../src/app.js';
import { migrate } from '../src/migrate.js';

let db;
let app;
const send = (method, url, payload) => app.inject({ method, url, payload });
const media = { title: 'The First Volume', kind: 'book', series: 'An Original Series', seriesNumber: 1, seriesTotal: 3, owned: true };

before(async () => {
  db = new PGlite();
  await migrate(db);
  await migrate(db); // Reapplying migrations is safe.
  app = buildApp({ db });
  await app.ready();
});
beforeEach(() => db.query('DELETE FROM media'));
after(async () => {
  await app?.close();
  await db?.close();
});

test('health endpoint checks the database', async () => {
  const result = await send('GET', '/api/health');
  assert.equal(result.statusCode, 200);
  assert.deepEqual(result.json(), { status: 'ok' });
});

test('creates media with defaults and reads the canonical response', async () => {
  const created = await send('POST', '/api/media', { kind: 'game', title: '  A Game  ' });
  assert.equal(created.statusCode, 201);
  const item = created.json();
  assert.match(item.id, /^[0-9a-f-]{36}$/);
  assert.equal(item.title, 'A Game');
  assert.equal(item.status, 'planned');
  assert.equal(item.owned, false);
  assert.equal(item.wishlist, false);
  assert.equal(item.seriesNumber, null);
  assert.equal(item.rating, null);
  assert.ok(item.createdAt && item.updatedAt);
  assert.deepEqual((await send('GET', '/api/media')).json(), [item]);
});

test('persists all fields, supports updates, and deletes media', async () => {
  const created = await send('POST', '/api/media', {
    ...media, creator: 'A. Creator', year: 2011, format: 'Hardcover',
    genre: 'Fantasy', rating: 4, notes: 'Interesting.', progress: 10,
    status: 'in_progress', wishlist: true,
  });
  assert.equal(created.statusCode, 201);
  const item = created.json();
  assert.equal(item.seriesNumber, 1);
  assert.equal(item.seriesTotal, 3);
  assert.equal(item.owned, true);
  assert.equal(item.wishlist, true); // Separate intention from ownership.
  assert.equal(item.rating, 4);
  assert.equal(item.progress, 10);
  assert.equal(item.notes, 'Interesting.');
  const updated = await send('PUT', '/api/media/' + item.id, {
    ...media, status: 'completed', progress: 100, rating: 5,
  });
  assert.equal(updated.statusCode, 200);
  assert.equal(updated.json().id, item.id);
  assert.equal(updated.json().status, 'completed');
  assert.equal(updated.json().progress, 100);
  assert.equal(updated.json().rating, 5);
  assert.equal(updated.json().createdAt, item.createdAt);
  assert.equal((await send('DELETE', '/api/media/' + item.id)).statusCode, 204);
  assert.deepEqual((await send('GET', '/api/media')).json(), []);
});

test('lists all categories sorted by title', async () => {
  for (const [kind, title] of [['film', 'Last'], ['game', 'First'], ['book', 'middle']]) {
    assert.equal((await send('POST', '/api/media', { kind, title })).statusCode, 201);
  }
  assert.deepEqual((await send('GET', '/api/media')).json().map(({ title }) => title),
    ['First', 'Last', 'middle']);
});

test('rejects invalid media and inconsistent series data', async () => {
  for (const invalid of [
    { ...media, kind: 'podcast' },
    { ...media, title: ' ' },
    { ...media, rating: 6 },
    { ...media, rating: '4' },
    { ...media, owned: 'true' },
    { ...media, seriesNumber: 4 },
    { ...media, series: '' },
    { ...media, progress: -1 },
    { ...media, status: 'unknown' },
    { ...media, extra: true },
  ]) {
    const response = await send('POST', '/api/media', invalid);
    assert.equal(response.statusCode, 400, JSON.stringify(invalid) + ': ' + response.body);
  }
  assert.deepEqual((await send('GET', '/api/media')).json(), []);
});

test('returns not found or bad request for missing/invalid IDs', async () => {
  const absent = randomUUID();
  assert.equal((await send('PUT', '/api/media/' + absent, media)).statusCode, 404);
  assert.equal((await send('DELETE', '/api/media/' + absent)).statusCode, 404);
  assert.equal((await send('DELETE', '/api/media/invalid')).statusCode, 400);
});

test('SQL-like input remains text rather than executing', async () => {
  const title = "Title'); DROP TABLE media; --";
  const created = await send('POST', '/api/media', { ...media, title });
  assert.equal(created.statusCode, 201);
  assert.equal((await send('GET', '/api/media')).json()[0].title, title);
});
