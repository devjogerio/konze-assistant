import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildApp } from '../app';
import type { AiClient } from '../integrations/ai/client';
import type { WhatsAppProvider } from '../integrations/whatsapp/types';

const fakeAi: AiClient = {
  configured: false,
  status: async () => ({
    status: 'offline',
    configured: false,
    service: null,
    version: null,
    detail: null,
  }),
  ask: async () => {
    throw new Error('não usado');
  },
};

function createFakeWhatsapp(overrides: Partial<WhatsAppProvider> = {}): WhatsAppProvider {
  return {
    name: 'wppconnect',
    status: () => ({
      provider: 'wppconnect',
      state: 'disconnected',
      detail: 'Sessão não iniciada.',
      session: 'konze',
      qr: null,
    }),
    start: vi.fn().mockResolvedValue(undefined),
    sendText: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('rotas de WhatsApp', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    await Promise.all(openApps.splice(0).map((app) => app.close()));
  });

  it('GET /api/v1/whatsapp/status retorna o contrato do provedor', async () => {
    const app = buildApp({}, { ai: fakeAi, whatsapp: createFakeWhatsapp() });
    openApps.push(app);

    const response = await app.inject({ method: 'GET', url: '/api/v1/whatsapp/status' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ provider: 'wppconnect', state: 'disconnected' });
  });

  it('POST connect dispara o pareamento WPPConnect e retorna 202', async () => {
    const whatsapp = createFakeWhatsapp();
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/session/connect',
    });
    expect(response.statusCode).toBe(202);
    expect(whatsapp.start).toHaveBeenCalledOnce();
  });

  it('não tenta iniciar sessão quando já está conectado', async () => {
    const whatsapp = createFakeWhatsapp({
      status: () => ({
        provider: 'wppconnect',
        state: 'connected',
        detail: 'Sessão conectada.',
        session: 'konze',
        qr: null,
      }),
    });
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/session/connect',
    });
    expect(response.statusCode).toBe(202);
    expect(whatsapp.start).not.toHaveBeenCalled();
  });

  it('retorna 409 para provedor sem pareamento por QR', async () => {
    const whatsapp = createFakeWhatsapp({ name: 'cloud_api' });
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/session/connect',
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'PROVIDER_WITHOUT_SESSION' });
  });

  it('encerra o provedor quando a aplicação fecha', async () => {
    const whatsapp = createFakeWhatsapp();
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    await app.close();
    expect(whatsapp.stop).toHaveBeenCalledOnce();
  });

  it('POST templates envia via Cloud API e retorna 200', async () => {
    const sent: Array<unknown> = [];
    const whatsapp = createFakeWhatsapp({
      name: 'cloud_api',
      sendTemplate: vi.fn().mockImplementation(async (input) => {
        sent.push(input);
      }),
    } as unknown as WhatsAppProvider);
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/templates',
      payload: {
        to: '+5511999999999',
        name: 'billing_saturday',
        category: 'utility',
        language: 'pt_BR',
        components: [{ type: 'body', text: 'Sua fatura vence sábado.' }],
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'sent', template: 'billing_saturday' });
    expect(sent).toHaveLength(1);
    expect((sent[0] as { readonly to: string }).to).toBe('+5511999999999');
  });

  it('POST templates retorna 409 para provedor sem sendTemplate', async () => {
    const whatsapp = createFakeWhatsapp({ name: 'cloud_api' });
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/templates',
      payload: { to: '+5511999999999', name: 'x', language: 'pt_BR' },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'PROVIDER_WITHOUT_TEMPLATES' });
  });

  it('POST templates retorna 400 quando to está faltando', async () => {
    const whatsapp = createFakeWhatsapp({
      name: 'cloud_api',
      sendTemplate: vi.fn().mockResolvedValue(undefined),
    } as unknown as WhatsAppProvider);
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/whatsapp/templates',
      payload: { name: 'x', language: 'pt_BR' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('GET templates retorna lista vazia com nota', async () => {
    const whatsapp = createFakeWhatsapp();
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/whatsapp/templates',
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ templates: [] });
    expect(response.json().note).toContain('Meta');
  });

  it('GET verify-connection retorna 200 com connected true', async () => {
    const whatsapp = createFakeWhatsapp({
      name: 'cloud_api',
      verifyConnection: vi.fn().mockResolvedValue({
        provider: 'cloud_api',
        connected: true,
        detail: 'Conexão ok.',
        lastCheckedAt: new Date().toISOString(),
      }),
    } as unknown as WhatsAppProvider);
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/whatsapp/verify-connection',
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      provider: 'cloud_api',
      connected: true,
    });
  });

  it('GET verify-connection retorna 409 para provedor sem verifyConnection', async () => {
    const whatsapp = createFakeWhatsapp({ name: 'cloud_api' });
    const app = buildApp({}, { ai: fakeAi, whatsapp });
    openApps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/whatsapp/verify-connection',
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'PROVIDER_WITHOUT_CONNECTION' });
  });
});
