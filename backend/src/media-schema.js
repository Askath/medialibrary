const optionalText = (maxLength) => ({ type: 'string', maxLength, default: '' });
const optionalInteger = (minimum, maximum) => ({
  type: ['integer', 'null'], minimum, maximum, default: null,
});

export const mediaBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['kind', 'title'],
  properties: {
    kind: { type: 'string', enum: ['book', 'film', 'game'] },
    title: { type: 'string', minLength: 1, maxLength: 300, pattern: '\\S' },
    creator: optionalText(300),
    year: optionalInteger(1, 9999),
    series: optionalText(300),
    seriesNumber: optionalInteger(1, 100000),
    seriesTotal: optionalInteger(1, 100000),
    status: {
      type: 'string',
      enum: ['planned', 'in_progress', 'completed', 'paused', 'abandoned'],
      default: 'planned',
    },
    owned: { type: 'boolean', default: false },
    wishlist: { type: 'boolean', default: false },
    rating: optionalInteger(1, 5),
    notes: optionalText(10000),
    genre: optionalText(300),
    format: optionalText(200),
    pages: optionalInteger(1, 1000000),
    pagesRead: optionalInteger(0, 1000000),
    gameLengthHours: { type: ['number', 'null'], minimum: 0.01, maximum: 1000000, default: null },
    hoursPlayed: { type: ['number', 'null'], minimum: 0, maximum: 1000000, default: null },
    progress: { type: ['number', 'null'], minimum: 0, maximum: 100, default: null },
  },
};

export const mediaParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
};

export function normalizeMedia(body) {
  const { title, creator, series, genre, format } = body;
  const normalized = {
    ...body,
    title: title.trim(),
    creator: creator.trim(),
    series: series.trim(),
    genre: genre.trim(),
    format: format.trim(),
  };
  if (!normalized.series && (body.seriesNumber !== null || body.seriesTotal !== null)) {
    return { error: 'Series number and total require a series name.' };
  }
  if (body.seriesNumber !== null && body.seriesTotal !== null && body.seriesNumber > body.seriesTotal) {
    return { error: 'Series number cannot exceed the series total.' };
  }
  if (body.kind !== 'book') {
    if (body.pages !== null || body.pagesRead !== null) {
      return { error: 'Page counts are only available for books.' };
    }
  } else if (body.pages !== null) {
    const pagesRead = body.pagesRead ?? 0;
    if (pagesRead > body.pages) {
      return { error: 'Pages read cannot exceed total pages.' };
    }
    normalized.pagesRead = pagesRead;
    // Round down to one decimal so an unfinished book never displays 100%.
    normalized.progress = Math.floor(pagesRead * 1000 / body.pages) / 10;
  } else if (body.pagesRead !== null) {
    return { error: 'Total pages are required when recording pages read.' };
  }
  if (body.kind !== 'game') {
    if (body.gameLengthHours !== null || body.hoursPlayed !== null) {
      return { error: 'Playtime is only available for games.' };
    }
  } else if (body.gameLengthHours !== null) {
    normalized.hoursPlayed = body.hoursPlayed ?? 0;
    normalized.progress = Math.min(100, Math.floor(normalized.hoursPlayed * 1000 / body.gameLengthHours) / 10);
  } else if (body.hoursPlayed !== null) {
    // Playtime remains useful for open-ended games with no known duration.
    normalized.progress = null;
  }
  if (body.kind === 'film') normalized.progress = null;
  // Existing books/games with no measured progress can retain a previous percentage.
  return { value: normalized };
}
