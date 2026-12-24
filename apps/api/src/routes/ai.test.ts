import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildApp } from '../app';
import { AiUnavailableError, type AiClient } from '../integrations/ai/client';
import type { WhatsAppProvider } from '../integrations/whatsapp/types';

const fakeWhatsapp: WhatsAppProvider = {
  name: 'cloud_api',
  status: () => ({
    provider: 'cloud_api',
    state: 'disconnected',
    detail: 'teste',
    session: null,
    qr: null,
  }),
  start: async () => undefined,
  sendText: async () => undefined,
  stop: async () => undefined,
};

const validAnswer = {
  answer: 'A franquia é de 1.800 km.',
  matched_id: 'franquia-km',
  source: 'Proposta Comercial',
  confidence: 0.8,
  handoff: false,
  suggestions: ['Como envio a foto do painel?'],
};

function createFakeAi(overrides: Partial<AiClient> = {}): AiClient {
  return {
    configured: true,
    status: vi.fn().mockResolvedValue({
      status: 'online',
      configured: true,
      service: 'konze-ai',
      version: '0.1.0',
      detail: null,
    }),
    ask: vi.fn().mockResolvedValue(validAnswer),
    ...overrides,
  };
}

describe('rotas de IA', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    await Promise.all(openApps.splice(0).map((app) => app.close()));
  });

  it('GET /api/v1/ai/status retorna o status do serviço Python', async () => {
    const app = buildApp({}, { ai: createFakeAi(), whatsapp: fakeWhatsapp });
    openApps.push(app);

    const response = await app.inject({ method: 'GET', url: '/api/v1/ai/status' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'online', service: 'konze-ai' });
  });

  it('POST /api/v1/ai/assistant/answer devolve resposta com fonte', async () => {
    const ai = createFakeAi();
    const app = buildApp({}, { ai, whatsapp: fakeWhatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/ai/assistant/answer',
      payload: { question: 'Qual a franquia de km?' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ matched_id: 'franquia-km', handoff: false });
    expect(ai.ask).toHaveBeenCalledWith('Qual a franquia de km?');
  });

  it('rejeita pergunta inválida com 400', async () => {
    const app = buildApp({}, { ai: createFakeAi(), whatsapp: fakeWhatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/ai/assistant/answer',
      payload: { question: ' ' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('responde 503 quando o serviço Python está indisponível', async () => {
    const ai = createFakeAi({
      ask: vi.fn().mockRejectedValue(new AiUnavailableError('offline')),
    });
    const app = buildApp({}, { ai, whatsapp: fakeWhatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/ai/assistant/answer',
      payload: { question: 'Qual a franquia de km?' },
    });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({ code: 'AI_UNAVAILABLE' });
  });
});
