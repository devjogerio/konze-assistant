import { healthResponseSchema } from '@konze/contracts';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../app';

describe('GET /api/v1/health', () => {
  const openApps: Array<ReturnType<typeof buildApp>> = [];

  afterEach(async () => {
    await Promise.all(openApps.splice(0).map((app) => app.close()));
  });

  it('retorna 200 com o contrato compartilhado', async () => {
    const app = buildApp();
    openApps.push(app);

    const response = await app.inject({ method: 'GET', url: '/api/v1/health' });

    expect(response.statusCode).toBe(200);
    expect(healthResponseSchema.parse(response.json())).toMatchObject({
      status: 'ok',
      service: 'konze-api',
    });
  });
});
