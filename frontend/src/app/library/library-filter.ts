import { LibraryView, MediaItem, MediaKind, MediaStatus } from './media.model';

export type OwnershipFilter = 'all' | 'owned' | 'missing';
export type SortOrder = 'recent' | 'title' | 'rating';

export interface LibraryFilters {
  view: LibraryView;
  query: string;
  kind: MediaKind | 'all';
  status: MediaStatus | 'all';
  ownership: OwnershipFilter;
  sort: SortOrder;
}

export function filterMedia(items: readonly MediaItem[], filter: LibraryFilters): MediaItem[] {
  const words = filter.query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    switch (filter.view) {
      case 'open':
        if (item.status === 'completed' || item.status === 'abandoned') return false;
        break;
      case 'wishlist':
        if (!item.wishlist) return false;
        break;
      case 'series':
        if (!item.series.trim()) return false;
        break;
      case 'book':
      case 'film':
      case 'game':
        if (item.kind !== filter.view) return false;
        break;
    }
    if (filter.kind !== 'all' && item.kind !== filter.kind) return false;
    if (filter.status !== 'all' && item.status !== filter.status) return false;
    if (filter.ownership === 'owned' && !item.owned) return false;
    if (filter.ownership === 'missing' && item.owned) return false;
    const searchable = [
      item.title, item.creator, item.genre, item.series, item.format,
      item.notes, item.year ?? '', item.kind,
    ].join(' ').toLocaleLowerCase();
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => {
    if (filter.sort === 'title') return a.title.localeCompare(b.title);
    if (filter.sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0) || a.title.localeCompare(b.title);
    return b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title);
  });
}

export interface SeriesGroup {
  key: string;
  kind: MediaKind;
  title: string;
  items: MediaItem[];
  total: number | null;
  ownedCount: number;
  missingNumbers: number[];
}

function seriesKey(item: MediaItem) {
  return `${item.kind}:${item.series.trim().toLocaleLowerCase()}`;
}

export function groupSeries(visible: readonly MediaItem[], all: readonly MediaItem[]): SeriesGroup[] {
  const groups = new Map<string, SeriesGroup>();
  for (const item of visible) {
    if (!item.series.trim()) continue;
    const key = seriesKey(item);
    const previous = groups.get(key);
    if (previous) {
      previous.items.push(item);
    } else {
      groups.set(key, {
        key, kind: item.kind, title: item.series.trim(), items: [item],
        total: null, ownedCount: 0, missingNumbers: [],
      });
    }
  }
  for (const group of groups.values()) {
    // Calculate collection statistics from the full library, not the filtered view.
    const allItems = all.filter(item => seriesKey(item) === group.key);
    const totals = allItems.map(item => item.seriesTotal).filter((value): value is number => value != null);
    group.total = totals.length ? Math.max(...totals, ...allItems.map(item => item.seriesNumber ?? 0)) : null;
    const owned = new Set(allItems.filter(item => item.owned && item.seriesNumber != null).map(item => item.seriesNumber));
    group.ownedCount = owned.size;
    if (group.total !== null) {
      group.missingNumbers = Array.from({length: group.total}, (_, index) => index + 1).filter(number => !owned.has(number));
    } else {
      group.missingNumbers = [...new Set(allItems.filter(item => item.seriesNumber != null && !owned.has(item.seriesNumber)).map(item => item.seriesNumber!))].sort((a, b) => a - b);
    }
    group.items.sort((a, b) => (a.seriesNumber ?? Infinity) - (b.seriesNumber ?? Infinity) || a.title.localeCompare(b.title));
  }
  return [...groups.values()].sort((a, b) => a.title.localeCompare(b.title));
}
