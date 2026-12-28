import { mediaBodySchema, mediaParamsSchema, normalizeMedia } from './media-schema.js';

export function registerMediaRoutes(app, repository) {
  const notFound = { message: 'Media item not found.' };

  app.get('/api/media', () => repository.list());

  app.post('/api/media', { schema: { body: mediaBodySchema } }, async (request, reply) => {
    const { error, value } = normalizeMedia(request.body);
    if (error) return reply.code(400).send({ message: error });
    const item = await repository.create(value);
    return reply.code(201).send(item);
  });

  app.post('/api/media/import', {
    bodyLimit: 20 * 1024 * 1024,
    schema: { body: { type: 'object', additionalProperties: false, required: ['items'],
      properties: { items: { type: 'array', minItems: 1, maxItems: 5000, items: mediaBodySchema } }
    } },
  }, async (request, reply) => {
    const items = [];
    for (const [index, raw] of request.body.items.entries()) {
      const { error, value } = normalizeMedia(raw);
      if (error) return reply.code(400).send({ message: `Item ${index + 1}: ${error}` });
      items.push(value);
    }
    return reply.code(201).send(await repository.import(items));
  });

  app.put('/api/media/:id', {
    schema: { params: mediaParamsSchema, body: mediaBodySchema },
  }, async (request, reply) => {
    const { error, value } = normalizeMedia(request.body);
    if (error) return reply.code(400).send({ message: error });
    const item = await repository.update(request.params.id, value);
    return item ?? reply.code(404).send(notFound);
  });

  app.delete('/api/media/:id', { schema: { params: mediaParamsSchema } }, async (request, reply) => {
    if (!await repository.remove(request.params.id)) return reply.code(404).send(notFound);
    return reply.code(204).send();
  });
}
