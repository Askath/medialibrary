import { readFile, readdir } from 'node:fs/promises';

const directory = new URL('../migrations/', import.meta.url);

export async function migrate(client) {
  await client.query('BEGIN');
  try {
    // Prevent simultaneous server instances applying a migration twice.
    await client.query('SELECT pg_advisory_xact_lock(78681041)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map(({ name }) => name));
    const files = (await readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
    for (const name of files) {
      if (applied.has(name)) continue;
      const sql = await readFile(new URL(name, directory), 'utf8');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
