import { describe, expect, it } from 'vitest';
import { gameProgress, validGameHours } from './game-progress';

describe('game progress', () => {
  it('uses the estimated length and caps the displayed percentage at 100', () => {
    expect(gameProgress(40, 12.5)).toBe(31.2);
    expect(gameProgress(40, 50)).toBe(100);
    expect(gameProgress(40, null)).toBe(0);
    expect(gameProgress(null, 50)).toBeNull();
  });
  it('requires positive length and nonnegative played time when provided', () => {
    expect(validGameHours(null, 5)).toBe(true);
    expect(validGameHours(5, 6)).toBe(true);
    expect(validGameHours(0, 0)).toBe(false);
    expect(validGameHours(5, -1)).toBe(false);
  });
});
