import { API_SERVICE_NAME, healthResponseSchema } from '@konze/contracts';
import type { FastifyInstance } from 'fastify';

const SERVICE_VERSION = '0.1.0';

/** Healthcheck simples; dependências externas serão checadas no endpoint /ready. */
export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async () => {
    return healthResponseSchema.parse({
      status: 'ok',
      service: API_SERVICE_NAME,
      version: SERVICE_VERSION,
      timestamp: new Date().toISOString(),
    });
  });
}
