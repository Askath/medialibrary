import Fastify from 'fastify';
import { mediaRepository } from './media-repository.js';
import { registerMediaRoutes } from './media-routes.js';

export function buildApp({ db, logger = false }) {
  const app = Fastify({
    logger,
    ajv: {
      customOptions: { coerceTypes: false, removeAdditional: false, useDefaults: true },
    },
  });

  app.get('/api/health', async (_, reply) => {
    try {
      await db.query('SELECT 1');
      return { status: 'ok' };
    } catch (error) {
      app.log.error(error, 'Database health check failed');
      return reply.code(503).send({ status: 'unavailable' });
    }
  });

  registerMediaRoutes(app, mediaRepository(db));
  app.setErrorHandler((error, request, reply) => {
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ message: error.message });
    }
    request.log.error(error);
    return reply.code(500).send({ message: 'An unexpected error occurred.' });
  });

  return app;
}
