import Papa from 'papaparse';
import { MediaDraft, MediaItem, MediaKind, MediaStatus, newMedia } from '../library/media.model';

export type ImportSource = 'auto' | 'generic' | 'goodreads' | 'steam';
export interface ImportRow { row: number; title: string; draft?: MediaDraft; error?: string; duplicate?: boolean; }
export const MAX_IMPORT_ROWS = 5000;
export const MAX_CSV_BYTES = 2 * 1024 * 1024;
const key = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
const identity = (item: Pick<MediaItem, 'kind' | 'title'>) => item.kind + ':' + item.title.trim().toLowerCase();

function number(raw: string, field: string, min: number, max: number, integer = true): number | null {
  if (!raw) return null;
  let value = raw.trim();
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) value = value.replace(/,/g, '');
  else if (/^\d+,\d+$/.test(value)) value = value.replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(value)) throw new Error(field + ' must be a number.');
  const result = Number(value);
  if (!Number.isFinite(result) || result < min || result > max || (integer && !Number.isInteger(result))) {
    throw new Error(field + ' is outside the permitted range.');
  }
  return result;
}

function hours(raw: string, field: string, minutes = false): number | null {
  if (!raw) return null;
  const combined = raw.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:h|hours?|hrs?)\s*(\d+(?:[.,]\d+)?)\s*(?:m|minutes?|mins?)$/i);
  if (combined) return (number(combined[1], field, 0, 1000000, false) ?? 0) + (number(combined[2], field, 0, 59, false) ?? 0) / 60;
  const minuteSuffix = /\s*(?:minutes?|mins?|m)$/i.test(raw);
  const cleaned = raw.replace(/\s*(?:hours?|hrs?|h|minutes?|mins?|m)$/i, '');
  const value = number(cleaned, field, 0, minutes || minuteSuffix ? 60000000 : 1000000, false);
  return value === null ? null : minutes || minuteSuffix ? value / 60 : value;
}

function bool(raw: string, field: string, fallback: boolean): boolean {
  if (!raw) return fallback;
  if (['true','yes','1','owned','y'].includes(raw.toLowerCase())) return true;
  if (['false','no','0','not owned','n'].includes(raw.toLowerCase())) return false;
  throw new Error(field + ' must be yes/no or true/false.');
}

function kind(raw: string, fallback: MediaKind): MediaKind {
  if (!raw) return fallback;
  switch (key(raw)) {
    case 'book': case 'books': return 'book';
    case 'film': case 'films': case 'movie': case 'movies': return 'film';
    case 'game': case 'games': case 'videogame': return 'game';
    default: throw new Error('Unknown media type: ' + raw);
  }
}

function status(raw: string, fallback: MediaStatus): MediaStatus {
  if (!raw) return fallback;
  switch (key(raw)) {
    case 'planned': case 'notstarted': case 'toread': case 'towatch': case 'toplay': case 'unplayed': case 'unread': case 'unwatched': case 'wishlist': return 'planned';
    case 'inprogress': case 'currentlyreading': case 'reading': case 'playing': case 'watching': return 'in_progress';
    case 'read': case 'watched': case 'completed': case 'finished': case 'beaten': return 'completed';
    case 'paused': case 'onhold': return 'paused';
    case 'abandoned': case 'dnf': case 'didnotfinish': case 'dropped': return 'abandoned';
    default: throw new Error('Unknown status: ' + raw);
  }
}

function validateText(value: string, field: string, max: number): string {
  if (value.length > max) throw new Error(field + ' exceeds ' + max + ' characters.');
  return value;
}

export function previewCsv(text: string, source: ImportSource, defaultKind: MediaKind, existing: readonly MediaItem[]): ImportRow[] {
  if (new TextEncoder().encode(text).length > MAX_CSV_BYTES) throw new Error('CSV exceeds 2 MB.');
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), {
    skipEmptyLines: 'greedy', delimitersToGuess: [',', ';', '\t'],
  });
  const fatal = parsed.errors.find(error => error.code !== 'UndetectableDelimiter');
  if (fatal) throw new Error('Invalid CSV: ' + fatal.message);
  const [header, ...records] = parsed.data;
  if (!header || !records.length) throw new Error('CSV must include a header and at least one data row.');
  if (records.length > MAX_IMPORT_ROWS) throw new Error('Import up to 5,000 rows at a time.');
  const headers = header.map(key);
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) throw new Error('CSV contains duplicate column names.');
  const titleHeaders = ['title', 'name', 'gamename', 'booktitle', 'filmtitle', 'game', 'book', 'movie', 'film'];
  if (!headers.some(value => titleHeaders.includes(value))) throw new Error('A Title or Name column is required.');

  const format = source !== 'auto' ? source :
    headers.includes('exclusiveshelf') || headers.includes('bookid') ? 'goodreads' :
    headers.includes('appid') || headers.includes('playtimeforever') || headers.includes('playtimeforeverminutes') ? 'steam' : 'generic';
  const fallbackKind = format === 'goodreads' ? 'book' : format === 'steam' ? 'game' : defaultKind;
  const seen = new Set(existing.map(identity));

  return records.map((cells, index): ImportRow => {
    const row = index + 2;
    const get = (...names: string[]) => {
      for (const name of names) {
        const i = headers.indexOf(key(name));
        if (i !== -1 && cells[i]?.trim()) return cells[i].trim();
      }
      return '';
    };
    const title = get(...titleHeaders);
    try {
      if (cells.length !== headers.length) throw new Error('Column count does not match the header.');
      if (!title) throw new Error('Title is required.');
      const mediaKind = kind(get('kind','media type','type'), fallbackKind);
      const draft = newMedia(mediaKind);
      draft.title = validateText(title, 'Title', 300);
      draft.creator = validateText(get('creator','author','director','developer'), 'Creator', 300);
      draft.year = number(get('year','release year','year published','original publication year'), 'Year', 0, 9999) || null;
      draft.series = validateText(get('series','series name'), 'Series', 300);
      draft.seriesNumber = number(get('seriesNumber','volume','volume number','part number'), 'Volume', 1, 100000);
      draft.seriesTotal = number(get('seriesTotal','total parts','total volumes'), 'Series total', 1, 100000);
      if ((!draft.series && (draft.seriesNumber !== null || draft.seriesTotal !== null)) ||
        (draft.seriesNumber !== null && draft.seriesTotal !== null && draft.seriesNumber > draft.seriesTotal)) throw new Error('Invalid series name, volume, or total.');
      draft.genre = validateText(get('genre','genres'), 'Genre', 300);
      draft.format = validateText(get('format','platform','binding') || (format === 'steam' ? 'Steam' : ''), 'Format', 200);
      draft.notes = validateText(get('notes','review','my review'), 'Review', 10000);
      draft.rating = number(get('my rating','rating'), 'Rating', 0, 5) || null;
      draft.owned = bool(get('owned','ownership'), 'Owned', format === 'steam' ||
        (number(get('owned copies'), 'Owned copies', 0, 1000000) ?? 0) > 0);
      draft.wishlist = bool(get('wishlist','shopping list','want to buy'), 'Wishlist', false);
      if (mediaKind === 'game') {
        const minutes = get('playtime_forever','playtime forever minutes','minutes played','playtime minutes');
        draft.hoursPlayed = minutes ? hours(minutes, 'Playtime', true) : hours(get('hoursPlayed','hours played','time played','playtime','playtime hours','hours'), 'Time played');
        draft.gameLengthHours = hours(get('gameLengthHours','game length hours','estimated game length','game length','length hours'), 'Game length');
        if (draft.gameLengthHours !== null && draft.gameLengthHours < 0.01) throw new Error('Game length must be positive.');
        if ((draft.hoursPlayed ?? 0) > 1000000 || (draft.gameLengthHours ?? 0) > 1000000) throw new Error('Playtime or length is too large.');
      }
      draft.status = status(get('status','exclusive shelf','watch status'), mediaKind === 'game' && (draft.hoursPlayed ?? 0) > 0 ? 'in_progress' : 'planned');
      if (mediaKind === 'book') {
        draft.pages = number(get('pages','total pages','number of pages'), 'Total pages', 0, 1000000) || null;
        draft.pagesRead = number(get('pagesRead','pages read'), 'Pages read', 0, 1000000);
        if (draft.pagesRead !== null && (draft.pages === null || draft.pagesRead > draft.pages)) throw new Error('Pages read requires total pages and cannot exceed them.');
        if (draft.status === 'completed' && draft.pages !== null && draft.pagesRead === null) draft.pagesRead = draft.pages;
      }
      const duplicate = seen.has(identity(draft));
      seen.add(identity(draft));
      return {row, title, draft, duplicate};
    } catch (error) {
      return {row, title, error: error instanceof Error ? error.message : 'Invalid row.'};
    }
  });
}
