export const MAX_GAME_HOURS = 1_000_000;

export function validGameHours(length: number | null, played: number | null): boolean {
  const validLength = length === null || (Number.isFinite(length) && length >= 0.01 && length <= MAX_GAME_HOURS);
  const validPlayed = played === null || (Number.isFinite(played) && played >= 0 && played <= MAX_GAME_HOURS);
  return validLength && validPlayed;
}

export function gameProgress(length: number | null, played: number | null): number | null {
  if (length === null || !validGameHours(length, played)) return null;
  return Math.min(100, Math.floor((played ?? 0) * 1000 / length) / 10);
}
