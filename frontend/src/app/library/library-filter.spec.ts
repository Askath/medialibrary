import { describe, expect, it } from 'vitest';
import { filterMedia, groupSeries, LibraryFilters } from './library-filter';
import { MediaItem, newMedia } from './media.model';

const make = (id: string, patch: Partial<MediaItem> = {}): MediaItem => ({
  ...newMedia(), id, title: id, createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z', ...patch,
});
const defaults: LibraryFilters = {view: 'all', query: '', kind: 'all', status: 'all', ownership: 'all', sort: 'recent'};

describe('library filters', () => {
  const entries = [
    make('A', {title: 'The Amber Library', creator: 'E. North', genre: 'Fantasy', owned: true, status: 'completed', rating: 5}),
    make('B', {title: 'Winter Road', kind: 'film', status: 'in_progress', wishlist: true}),
    make('C', {title: 'Nightfall', kind: 'game', status: 'abandoned', rating: 2}),
    make('D', {title: 'Next Chapter', status: 'planned', wishlist: true}),
    make('E', {title: 'Halfway', status: 'paused', owned: true}),
  ];

  it('finds words across multiple fields independent of case', () => {
    expect(filterMedia(entries, {...defaults, query: 'fantasy AMBER north'}).map(item => item.id)).toEqual(['A']);
  });

  it('includes backlog across media types and excludes completed and abandoned', () => {
    expect(filterMedia(entries, {...defaults, view: 'open', sort: 'title'}).map(item => item.id)).toEqual(['E', 'D', 'B']);
  });

  it('filters wishlist and kind independently of ownership', () => {
    expect(filterMedia(entries, {...defaults, view: 'wishlist', kind: 'film', ownership: 'missing'}).map(item => item.id)).toEqual(['B']);
    expect(filterMedia(entries, {...defaults, view: 'book', ownership: 'owned'}).map(item => item.id)).toEqual(['E', 'A']);
  });

  it('sorts rated works first', () => {
    expect(filterMedia(entries, {...defaults, sort: 'rating'}).map(item => item.id).slice(0, 2)).toEqual(['A', 'C']);
  });
});

describe('series collections', () => {
  it('calculates missing volume numbers from the full collection even when a filter hides owned items', () => {
    const volume1 = make('one', {series: ' Dawn ', seriesNumber: 1, seriesTotal: 4, owned: true});
    const volume2 = make('two', {series: 'dawn', seriesNumber: 2, owned: false});
    const volume4 = make('four', {series: 'Dawn', seriesNumber: 4, owned: true});
    const unrelated = make('game', {kind: 'game', series: 'Dawn', seriesNumber: 1, owned: true});
    const groups = groupSeries([volume2], [volume1, volume2, volume4, unrelated]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({total: 4, ownedCount: 2, missingNumbers: [2,3], items: [volume2]});
  });

  it('does not count the same owned volume twice or infer an unknown total', () => {
    const items = [
      make('a', {series: 'Orbit', seriesNumber: 1, owned: true}),
      make('b', {series: 'Orbit', seriesNumber: 1, owned: true}),
      make('c', {series: 'Orbit', seriesNumber: 3, owned: false}),
    ];
    expect(groupSeries(items, items)[0]).toMatchObject({total: null, ownedCount: 1, missingNumbers: [3]});
  });
});
