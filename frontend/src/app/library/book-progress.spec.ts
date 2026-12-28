import { describe, expect, it } from 'vitest';
import { bookProgress, validBookPages } from './book-progress';

describe('book reading progress', () => {
  it('calculates the reading percentage from page counts', () => {
    expect(bookProgress(400, 120)).toBe(30);
    expect(bookProgress(320, null)).toBe(0);
    expect(bookProgress(320, 320)).toBe(100);
    expect(bookProgress(2000, 1999)).toBe(99.9);
    expect(bookProgress(null, null)).toBeNull();
  });
  it('validates whole page counts and their range', () => {
    expect(validBookPages(null, null)).toBe(true);
    expect(validBookPages(null, 10)).toBe(false);
    expect(validBookPages(100, 101)).toBe(false);
    expect(validBookPages(100, -1)).toBe(false);
    expect(validBookPages(0, 0)).toBe(false);
    expect(validBookPages(100.5, 50)).toBe(false);
    expect(validBookPages(100, 50.5)).toBe(false);
  });
});
