import { describe, expect, it, vi } from 'vitest';

import { createCloudApiProvider, classifyError } from './cloud-api-provider';
import { WhatsAppNotConfiguredError } from './types';
import { createWppConnectProvider, mapWppStatus } from './wppconnect-provider';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('mapWppStatus', () => {
  it('traduz os principais status do WPPConnect', () => {
    expect(mapWppStatus('isLogged').state).toBe('connected');
    expect(mapWppStatus('inChat').state).toBe('connected');
    expect(mapWppStatus('notLogged').state).toBe('qr_pending');
    expect(mapWppStatus('qrReadSuccess').state).toBe('connecting');
    expect(mapWppStatus('browserClose').state).toBe('disconnected');
    expect(mapWppStatus('qrReadError').state).toBe('error');
  });
});

describe('createCloudApiProvider', () => {
  it('sem credenciais fica desconectado e recusa envio', async () => {
    const provider = createCloudApiProvider({});
    expect(provider.status().state).toBe('disconnected');
    await expect(provider.sendText('11999998888', 'Oi')).rejects.toBeInstanceOf(
      WhatsAppNotConfiguredError,
    );
  });

  it('envia texto pelo endpoint da Cloud API com Bearer token', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ messages: [{ id: 'wamid.1' }] }));
    const provider = createCloudApiProvider({
      phoneNumberId: '123',
      accessToken: 'token',
      apiVersion: 'v21.0',
      fetchImpl,
    });

    await provider.sendText('(11) 99999-8888', ' Olá ');

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('https://graph.facebook.com/v21.0/123/messages');
    expect(init?.headers).toMatchObject({ authorization: 'Bearer token' });
    expect(JSON.parse(String(init?.body))).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '5511999998888',
      type: 'text',
      text: { body: 'Olá', preview_url: false },
    });
  });

  it('propaga erro HTTP da Cloud API classificado', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 401));
    const provider = createCloudApiProvider({
      phoneNumberId: '123',
      accessToken: 'token',
      fetchImpl,
    });
    const error = await provider
      .sendText('11999998888', 'Oi')
      .then(() => undefined)
      .catch((e) => e);
    expect(error).toMatchObject({
      code: 'authentication_error',
      statusCode: 401,
      retryable: false,
    });
  });

  it('envia template com nome, idioma e componentes', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ messages: [{ id: 'wamid.2' }] }));
    const provider = createCloudApiProvider({
      phoneNumberId: '123',
      accessToken: 'token',
      fetchImpl,
    });

    await provider.sendTemplate?.({
      to: '(11) 99999-8888',
      templateName: 'billing_saturday',
      languageCode: 'pt_BR',
      components: [{ type: 'body', text: 'Sua fatura de R$ 100,00 vence sábado.' }],
    });

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('https://graph.facebook.com/v21.0/123/messages');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '5511999998888',
      type: 'template',
      template: {
        name: 'billing_saturday',
        language: { code: 'pt_BR' },
        components: [{ type: 'body', text: 'Sua fatura de R$ 100,00 vence sábado.' }],
      },
    });
  });

  it('recusa envio de template sem credenciais', async () => {
    const provider = createCloudApiProvider({});
    await expect(
      provider.sendTemplate?.({ to: '11999998888', templateName: 'x', languageCode: 'pt_BR' }),
    ).rejects.toBeInstanceOf(WhatsAppNotConfiguredError);
  });

  describe('classifyError', () => {
    it('classifica 401 como authentication_error sem retry', () => {
      const error = classifyError(new Response('', { status: 401 }));
      expect(error.code).toBe('authentication_error');
      expect(error.retryable).toBe(false);
      expect(error.statusCode).toBe(401);
    });

    it('classifica 429 como rate_limit com retry', () => {
      const error = classifyError(new Response('', { status: 429 }));
      expect(error.code).toBe('rate_limit');
      expect(error.retryable).toBe(true);
    });

    it('classifica telefone inválido como phone_invalid sem retry', () => {
      const error = classifyError(new Error('Invalid phone number'));
      expect(error.code).toBe('phone_invalid');
      expect(error.retryable).toBe(false);
    });

    it('classifica 5xx como server_error com retry', () => {
      const error = classifyError(new Response('', { status: 500 }));
      expect(error.code).toBe('server_error');
      expect(error.retryable).toBe(true);
    });

    it('classifica erro de rede sem status como unknown com retry', () => {
      const error = classifyError(new Error('fetch failed'));
      expect(error.code).toBe('unknown');
      expect(error.retryable).toBe(true);
    });
  });

  describe('verifyConnection', () => {
    it('retorna connected true quando a Cloud API responde 200', async () => {
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ id: '123' }));
      const provider = createCloudApiProvider({
        phoneNumberId: '123',
        accessToken: 'token',
        fetchImpl,
      });

      const connection = await provider.verifyConnection?.();
      expect(connection?.connected).toBe(true);
      expect(connection?.provider).toBe('cloud_api');
      expect(connection?.detail).toContain('verificada');
    });

    it('retorna connected false sem credenciais', async () => {
      const provider = createCloudApiProvider({});
      const connection = await provider.verifyConnection?.();
      expect(connection?.connected).toBe(false);
      expect(connection?.detail).toContain('não configuradas');
    });

    it('retorna connected false quando a Cloud API responde erro', async () => {
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({}, 401));
      const provider = createCloudApiProvider({
        phoneNumberId: '123',
        accessToken: 'token',
        fetchImpl,
      });

      const connection = await provider.verifyConnection?.();
      expect(connection?.connected).toBe(false);
    });
  });
});

describe('createWppConnectProvider', () => {
  it('expõe o QR enquanto aguarda login e envia texto após conectar', async () => {
    const fakeClient = {
      sendText: vi.fn().mockResolvedValue({ id: 'msg-1' }),
      close: vi.fn().mockResolvedValue(true),
    };
    let resolveClient: (client: typeof fakeClient) => void = () => undefined;
    let capturedOnQr = '';
    const createFactory = vi.fn((options: Record<string, unknown>) => {
      const catchQr = options.catchQR as (
        base64: string,
        ascii: string,
        attempt: number,
        full?: string | null,
      ) => void;
      catchQr('YWJj', 'ASCII-QR', 1, null);
      return new Promise<typeof fakeClient>((resolve) => {
        resolveClient = resolve;
      });
    });

    const provider = createWppConnectProvider({
      session: 'teste',
      folder: 'storage/wppconnect-test',
      headless: true,
      createFactory,
      onQr: (ascii) => {
        capturedOnQr = ascii;
      },
    });

    const starting = provider.start();
    expect(provider.status()).toMatchObject({
      provider: 'wppconnect',
      state: 'qr_pending',
      session: 'teste',
    });
    expect(provider.status().qr).toBe('data:image/png;base64,YWJj');
    expect(capturedOnQr).toBe('ASCII-QR');

    resolveClient(fakeClient);
    await starting;
    expect(provider.status()).toMatchObject({ state: 'connected', qr: null });

    await provider.sendText('(11) 99999-8888', '  Olá  ');
    expect(fakeClient.sendText).toHaveBeenCalledWith('5511999998888@c.us', 'Olá');

    await provider.stop();
    expect(fakeClient.close).toHaveBeenCalledOnce();
    expect(provider.status().state).toBe('disconnected');
  });

  it('registra erro quando a sessão não abre', async () => {
    const provider = createWppConnectProvider({
      session: 'teste',
      folder: 'storage/wppconnect-test',
      headless: true,
      createFactory: vi.fn().mockRejectedValue(new Error('Chrome não encontrado')),
    });

    await expect(provider.start()).rejects.toThrow('Chrome não encontrado');
    expect(provider.status()).toMatchObject({ state: 'error', detail: 'Chrome não encontrado' });
  });

  it('valida telefone antes de iniciar o navegador', async () => {
    const createFactory = vi.fn();
    const provider = createWppConnectProvider({
      session: 'teste',
      folder: 'storage/wppconnect-test',
      headless: true,
      createFactory,
    });

    await expect(provider.sendText('123', 'Oi')).rejects.toThrow('Telefone inválido');
    expect(createFactory).not.toHaveBeenCalled();
  });
});
