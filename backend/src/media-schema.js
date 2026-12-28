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
  return { value: normalized };
}
