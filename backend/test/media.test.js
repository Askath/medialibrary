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

test('calculates and persists book progress from pages, ignoring manual percentages', async () => {
  const created = await send('POST', '/api/media', {...media, pages: 400, pagesRead: 120, progress: 99});
  assert.equal(created.statusCode, 201);
  const item = created.json();
  assert.equal(item.pages, 400);
  assert.equal(item.pagesRead, 120);
  assert.equal(item.progress, 30);
  const updated = await send('PUT', '/api/media/' + item.id, {...media, pages: 400, pagesRead: 400});
  assert.equal(updated.statusCode, 200);
  assert.equal(updated.json().progress, 100);
  assert.equal((await send('GET', '/api/media')).json()[0].pagesRead, 400);
});

test('defaults unread books to zero and never rounds an unfinished book up to 100%', async () => {
  const created = await send('POST', '/api/media', {...media, pages: 2000});
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().pagesRead, 0);
  assert.equal(created.json().progress, 0);
  const updated = await send('PUT', '/api/media/' + created.json().id, {...media, pages: 2000, pagesRead: 1999});
  assert.equal(updated.statusCode, 200);
  assert.equal(updated.json().progress, 99.9);
});

test('rejects invalid counts and page fields for films and games', async () => {
  for (const invalid of [
    {...media, pages: 0}, {...media, pages: 100.5}, {...media, pages: 100, pagesRead: -1},
    {...media, pages: 100, pagesRead: 101}, {...media, pages: 100, pagesRead: 2.5},
    {...media, pagesRead: 10}, {...media, kind: 'film', pages: 10}, {...media, kind: 'game', pages: 10},
  ]) {
    assert.equal((await send('POST', '/api/media', invalid)).statusCode, 400, JSON.stringify(invalid));
  }
  for (const kind of ['film', 'game']) {
    const created = await send('POST', '/api/media', {kind, title: kind, progress: 35});
    assert.equal(created.statusCode, 201);
    assert.equal(created.json().progress, kind === 'film' ? null : 35);
    assert.equal(created.json().pages, null);
  }
});

test('game progress is estimated from hours and permits exceeding the estimated length', async () => {
  const created = await send('POST', '/api/media', {kind:'game', title:'Game', gameLengthHours: 40, hoursPlayed: 12.5, progress: 10});
  assert.equal(created.statusCode, 201);
  assert.equal(created.json().progress, 31.2);
  assert.equal(created.json().gameLengthHours, 40);
  assert.equal(created.json().hoursPlayed, 12.5);
  const updated = await send('PUT', '/api/media/' + created.json().id, {kind:'game', title:'Game', gameLengthHours: 40, hoursPlayed: 45});
  assert.equal(updated.statusCode, 200);
  assert.equal(updated.json().progress, 100);
  assert.equal(updated.json().hoursPlayed, 45);
  assert.equal(updated.json().status, 'planned');
});

test('allows playtime without an estimate, defaults time played to zero, and validates game fields', async () => {
  const withoutLength = await send('POST', '/api/media', {kind:'game', title:'Sandbox', hoursPlayed: 105.5});
  assert.equal(withoutLength.statusCode, 201);
  assert.equal(withoutLength.json().progress, null);
  assert.equal(withoutLength.json().hoursPlayed, 105.5);
  const zero = await send('POST', '/api/media', {kind:'game', title:'Not started', gameLengthHours: 30});
  assert.equal(zero.statusCode, 201);
  assert.equal(zero.json().hoursPlayed, 0);
  assert.equal(zero.json().progress, 0);
  for (const invalid of [
    {kind:'game', gameLengthHours:0}, {kind:'game', hoursPlayed:-1},
    {kind:'book', hoursPlayed:5}, {kind:'film', gameLengthHours:4},
  ]) {
    assert.equal((await send('POST', '/api/media', {title:'Invalid', ...invalid})).statusCode, 400);
  }
});

test('bulk import inserts valid rows atomically and skips existing and repeated titles per media type', async () => {
  await send('POST', '/api/media', {kind:'book', title:'Existing', rating:5});
  const items = [
    {kind:'book', title:' existing ', rating:1},
    {kind:'book', title:'New book', pages:250, pagesRead:125},
    {kind:'book', title:'NEW BOOK'},
    {kind:'game', title:'New book', hoursPlayed:4, gameLengthHours:10},
    {kind:'film', title:'New film', status:'completed'},
  ];
  const result = await send('POST', '/api/media/import', {items});
  assert.equal(result.statusCode, 201, result.body);
  assert.deepEqual(result.json(), {imported:3, skipped:2});
  const saved = (await send('GET', '/api/media')).json();
  assert.equal(saved.length, 4);
  assert.equal(saved.find(x => x.title === 'Existing').rating, 5);
  assert.equal(saved.find(x => x.title === 'New book' && x.kind === 'book').progress, 50);
  assert.equal(saved.find(x => x.kind === 'game').progress, 40);
  assert.deepEqual((await send('POST', '/api/media/import', {items})).json(), {imported:0, skipped:5});
});

test('bulk import rejects invalid rows before any writes', async () => {
  const response = await send('POST', '/api/media/import', {items:[
    {kind:'film', title:'Valid'},
    {kind:'book', title:'Invalid pages', pages:100, pagesRead:101},
  ]});
  assert.equal(response.statusCode, 400);
  assert.deepEqual((await send('GET', '/api/media')).json(), []);
});
