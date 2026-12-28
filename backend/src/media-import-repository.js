import { randomUUID } from 'node:crypto';

// Import in one transaction. Serialize imports with ordinary media writes so
// another browser tab cannot create duplicates between checking and inserting.
async function transaction(db, work) {
  if (typeof db.transaction === 'function') return db.transaction(work); // PGlite test adapter
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function importMedia(db, items) {
  const data = items.map((item, ordinal) => ({
    ...item, id: randomUUID(), ordinal,
  }));
  return transaction(db, async client => {
    await client.query('LOCK TABLE media IN SHARE ROW EXCLUSIVE MODE');
    const { rows } = await client.query(`
      WITH incoming AS (
        SELECT * FROM jsonb_to_recordset($1::jsonb) AS i(
          id uuid, ordinal integer, kind text, title text, creator text, year integer,
          series text, "seriesNumber" integer, "seriesTotal" integer, status text,
          owned boolean, wishlist boolean, rating smallint, notes text, genre text,
          format text, progress double precision, pages integer, "pagesRead" integer,
          "gameLengthHours" double precision, "hoursPlayed" double precision
        )
      ),
      distinct_items AS (
        SELECT DISTINCT ON (kind, lower(trim(title))) *
        FROM incoming ORDER BY kind, lower(trim(title)), ordinal
      )
      INSERT INTO media (
        id, kind, title, creator, year, series, series_number, series_total, status,
        owned, wishlist, rating, notes, genre, format, progress, pages, pages_read,
        game_length_hours, hours_played
      )
      SELECT id, kind, title, creator, year, series, "seriesNumber", "seriesTotal", status,
        owned, wishlist, rating, notes, genre, format, progress, pages, "pagesRead",
        "gameLengthHours", "hoursPlayed"
      FROM distinct_items d
      WHERE NOT EXISTS (
        SELECT 1 FROM media m WHERE m.kind = d.kind AND lower(trim(m.title)) = lower(trim(d.title))
      )
      RETURNING id
    `, [JSON.stringify(data)]);
    return { imported: rows.length, skipped: items.length - rows.length };
  });
}
