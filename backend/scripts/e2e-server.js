import { PGlite } from '@electric-sql/pglite';
import { buildApp } from '../src/app.js';
import { migrate } from '../src/migrate.js';

const db = new PGlite();
await migrate(db);
const app = buildApp({db});
await app.listen({host: '127.0.0.1', port: 3000});
for (const signal of ['SIGINT','SIGTERM']) {
  process.once(signal, async () => { await app.close(); await db.close(); });
}
