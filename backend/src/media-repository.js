import { randomUUID } from 'node:crypto';
import { importMedia } from './media-import-repository.js';

const columns = `id, kind, title, creator, year, series, series_number AS "seriesNumber",
  series_total AS "seriesTotal", status, owned, wishlist, rating, notes, genre,
  format, CASE WHEN kind = 'film' THEN NULL ELSE progress END AS progress, pages, pages_read AS "pagesRead", game_length_hours AS "gameLengthHours", hours_played AS "hoursPlayed", created_at AS "createdAt", updated_at AS "updatedAt"`;

function values(item) {
  return [
    item.kind, item.title, item.creator, item.year, item.series, item.seriesNumber,
    item.seriesTotal, item.status, item.owned, item.wishlist, item.rating, item.notes,
    item.genre, item.format, item.progress, item.pages, item.pagesRead, item.gameLengthHours, item.hoursPlayed,
  ];
}

export function mediaRepository(db) {
  return {
    import: items => importMedia(db, items),
    async list() {
      const { rows } = await db.query(
        `SELECT ${columns} FROM media ORDER BY lower(title), id`,
      );
      return rows;
    },
    async create(item) {
      const { rows } = await db.query(
        `INSERT INTO media (
          id, kind, title, creator, year, series, series_number, series_total,
          status, owned, wishlist, rating, notes, genre, format, progress, pages, pages_read, game_length_hours, hours_played
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
        RETURNING ${columns}`,
        [randomUUID(), ...values(item)],
      );
      return rows[0];
    },
    async update(id, item) {
      const { rows } = await db.query(
        `UPDATE media SET kind=$2, title=$3, creator=$4, year=$5, series=$6,
          series_number=$7, series_total=$8, status=$9, owned=$10, wishlist=$11,
          rating=$12, notes=$13, genre=$14, format=$15, progress=$16, pages=$17, pages_read=$18, game_length_hours=$19, hours_played=$20, updated_at=now()
        WHERE id=$1 RETURNING ${columns}`,
        [id, ...values(item)],
      );
      return rows[0];
    },
    async remove(id) {
      const { rows } = await db.query('DELETE FROM media WHERE id=$1 RETURNING id', [id]);
      return rows.length > 0;
    },
  };
}
