import { Pool } from 'pg';
import { buildApp } from './app.js';
import { migrate } from './migrate.js';

const { DATABASE_URL, PORT = '3000' } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL must be set');

const db = new Pool({ connectionString: DATABASE_URL });
const app = buildApp({ db, logger: true });

try {
  const client = await db.connect();
  try {
    await migrate(client);
  } finally {
    client.release();
  }
  await app.listen({ host: '0.0.0.0', port: Number(PORT) });
} catch (error) {
  app.log.error(error, 'Unable to start MediaLibrary');
  await db.end();
  process.exitCode = 1;
}

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    await app.close();
    await db.end();
  } catch (error) {
    app.log.error(error, 'Shutdown failed');
    process.exitCode = 1;
  }
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
