import { describe, expect, it, vi } from 'vitest';

import { AiUnavailableError, createAiClient } from './client';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('createAiClient', () => {
  it('sem baseUrl fica offline e não dispara requisição', async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const client = createAiClient({ fetchImpl });

    await expect(client.status()).resolves.toMatchObject({
      status: 'offline',
      configured: false,
    });
    await expect(client.ask('Qual a franquia?')).rejects.toBeInstanceOf(AiUnavailableError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('consulta /health e reporta serviço online', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ status: 'ok', service: 'konze-ai', version: '0.1.0' }));
    const client = createAiClient({ baseUrl: 'http://127.0.0.1:8000/', fetchImpl });

    await expect(client.status()).resolves.toEqual({
      status: 'online',
      configured: true,
      service: 'konze-ai',
      version: '0.1.0',
      detail: null,
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/health',
      expect.objectContaining({ headers: { 'content-type': 'application/json' } }),
    );
  });

  it('envia a pergunta e valida a resposta do assistente', async () => {
    const answer = {
      answer: 'A franquia é de 1.800 km.',
      matched_id: 'franquia-km',
      source: 'Proposta Comercial',
      confidence: 0.8,
      handoff: false,
      suggestions: [],
    };
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(answer));
    const client = createAiClient({ baseUrl: 'http://ai', fetchImpl });

    await expect(client.ask('Qual a franquia?')).resolves.toEqual(answer);
    const [, init] = fetchImpl.mock.calls[0] ?? [];
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ question: 'Qual a franquia?' });
  });

  it('transforma falhas HTTP e respostas inválidas em AiUnavailableError', async () => {
    const failing = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 500));
    await expect(
      createAiClient({ baseUrl: 'http://ai', fetchImpl: failing }).status(),
    ).resolves.toMatchObject({
      status: 'offline',
    });

    const invalid = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ ok: true }));
    const client = createAiClient({ baseUrl: 'http://ai', fetchImpl: invalid });
    await expect(client.ask('Pergunta')).rejects.toBeInstanceOf(AiUnavailableError);
  });
});
