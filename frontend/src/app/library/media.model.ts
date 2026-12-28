export type MediaKind = 'book' | 'film' | 'game';
export type MediaStatus = 'planned' | 'in_progress' | 'completed' | 'paused' | 'abandoned';
export type LibraryView = 'all' | 'open' | MediaKind | 'wishlist' | 'series';

export interface MediaDraft {
  kind: MediaKind;
  title: string;
  creator: string;
  year: number | null;
  series: string;
  seriesNumber: number | null;
  seriesTotal: number | null;
  status: MediaStatus;
  owned: boolean;
  wishlist: boolean;
  rating: number | null;
  notes: string;
  genre: string;
  format: string;
  progress: number | null;
  pages: number | null;
  pagesRead: number | null;
  gameLengthHours: number | null;
  hoursPlayed: number | null;
}

export interface MediaItem extends MediaDraft {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const KINDS: ReadonlyArray<{value: MediaKind; label: string}> = [
  {value: 'book', label: 'Book'},
  {value: 'film', label: 'Film'},
  {value: 'game', label: 'Game'},
];

export const STATUSES: ReadonlyArray<{value: MediaStatus; label: string}> = [
  {value: 'planned', label: 'Not started'},
  {value: 'in_progress', label: 'In progress'},
  {value: 'completed', label: 'Completed'},
  {value: 'paused', label: 'Paused'},
  {value: 'abandoned', label: 'Abandoned'},
];

export function newMedia(kind: MediaKind = 'book', wishlist = false): MediaDraft {
  return {
    kind, title: '', creator: '', year: null, series: '', seriesNumber: null,
    seriesTotal: null, status: 'planned', owned: false, wishlist, rating: null,
    notes: '', genre: '', format: '', progress: null, pages: null, pagesRead: null, gameLengthHours: null, hoursPlayed: null,
  };
}

export const kindLabel = (value: MediaKind) => KINDS.find(kind => kind.value === value)?.label ?? value;
export const statusLabel = (value: MediaStatus) => STATUSES.find(status => status.value === value)?.label ?? value;

export function toDraft(item: MediaItem): MediaDraft {
  return {
    kind: item.kind, title: item.title, creator: item.creator, year: item.year,
    series: item.series, seriesNumber: item.seriesNumber, seriesTotal: item.seriesTotal,
    status: item.status, owned: item.owned, wishlist: item.wishlist, rating: item.rating,
    notes: item.notes, genre: item.genre, format: item.format, progress: item.progress, pages: item.pages, pagesRead: item.pagesRead, gameLengthHours: item.gameLengthHours, hoursPlayed: item.hoursPlayed,
  };
}
