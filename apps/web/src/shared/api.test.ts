import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DemoVehicle } from '../demo/data';
import { mockPanelReading } from '../demo/operations';
import { DEMO_MODE } from './build';

const vehicle: DemoVehicle = {
  id: 'v-test',
  model: 'BYD Dolphin',
  plate: 'ABC-1D23',
  driver: 'João Silva',
  billing: 'pago',
  billingAmountCents: 115_000,
  billingNote: 'Pago',
  status: 'locado',
  battery: 88,
  kmWeek: 352,
  odometerKm: 42_350,
  panelPhoto: true,
  nextMaintenanceKm: 50_000,
  chargerOk: true,
  chargerSerial: 'EV-CH-220V-101',
  chargerDelivered: true,
  loyaltyWeeks: 25,
  depositPaid: 9,
  blocked: false,
};

function jsonResponse(data: unknown, ok = true): Response {
  return {
    ok,
    status: ok ? 200 : 500,
    json: async () => data,
  } as Response;
}

describe('shared/api', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('window', {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    });
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('usa o modo demo no build estático', () => {
    expect(typeof DEMO_MODE).toBe('boolean');
  });

  it('retorna o status do WhatsApp da API quando a chamada funciona', async () => {
    const apiStatus = {
      provider: 'wppconnect',
      state: 'connected',
      detail: 'ok',
      session: 'konze',
      qr: null,
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(apiStatus));
    const { getWhatsAppStatus } = await import('./api');
    const result = await getWhatsAppStatus();
    expect(result).toEqual({ ok: true, data: apiStatus, source: 'api' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/whatsapp/status',
      expect.objectContaining({ headers: expect.objectContaining({ Accept: 'application/json' }) }),
    );
  });

  it('faz fallback demo quando a API do WhatsApp falha', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, false));
    const { getWhatsAppStatus } = await import('./api');
    const result = await getWhatsAppStatus();
    expect(result.ok).toBe(false);
    expect(result.source).toBe('demo');
    expect(result.error).toBe('HTTP 500');
    expect(result.data).toMatchObject({
      provider: 'wppconnect',
      state: 'connected',
      session: 'konze-demo',
      qr: null,
    });
  });

  it('faz fallback demo quando a API de IA está indisponível', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    const { getAiStatus } = await import('./api');
    const result = await getAiStatus();
    expect(result).toMatchObject({
      ok: false,
      source: 'demo',
      error: 'network down',
    });
    expect(result.data).toMatchObject({ status: 'offline', service: 'konze-ai', version: 'demo' });
  });

  it('retorna o status da IA da API quando disponível', async () => {
    const apiStatus = {
      status: 'online',
      service: 'konze-ai',
      version: '1.2.3',
      detail: 'ok',
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(apiStatus));
    const { getAiStatus } = await import('./api');
    await expect(getAiStatus()).resolves.toEqual({
      ok: true,
      data: apiStatus,
      source: 'api',
    });
  });

  it('responde perguntas do assistente pela API e por fallback local', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ answer: 'Resposta da API', handoff: false, confidence: 0.9 }),
    );
    const { askAssistant } = await import('./api');
    const apiAnswer = await askAssistant('Como cobrar PIX?');
    expect(apiAnswer).toEqual({
      ok: true,
      source: 'api',
      data: { answer: 'Resposta da API', handoff: false, confidence: 0.9 },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/ai/assistant/answer',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ question: 'Como cobrar PIX?' }),
      }),
    );

    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const fallback = await askAssistant('Como funciona o sinistro?');
    expect(fallback.ok).toBe(false);
    expect(fallback.source).toBe('demo');
    expect(fallback.error).toBe('offline');
    expect(fallback.data.answer).toContain('0800 222 8000');
    expect(fallback.data.confidence).toBe(0.72);
  });

  it('analisa a foto do painel com leitura local quando a API falha', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockRejectedValueOnce(new Error('offline'));
      const { analyzePanelPhoto } = await import('./api');
      const pending = analyzePanelPhoto(vehicle, 1);
      await vi.runAllTimersAsync();
      const result = await pending;
      const expected = mockPanelReading(vehicle, 1);
      expect(result).toMatchObject({
        ...expected,
        source: 'demo',
        attempts: 2,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('analisa a foto do painel usando o status da IA quando a API responde', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ status: 'online', service: 'konze-ai', version: '1', detail: 'ok' }),
      );
      const { analyzePanelPhoto } = await import('./api');
      const pending = analyzePanelPhoto(vehicle, 0);
      await vi.runAllTimersAsync();
      const result = await pending;
      expect(result).toMatchObject({
        ...mockPanelReading(vehicle, 0),
        source: 'api',
        attempts: 1,
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('shared/api em modo demo (VITE_DEMO_MODE=true)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('não faz chamadas de rede e responde com dados locais', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_DEMO_MODE', 'true');
    vi.stubGlobal('window', {
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    });
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchSpy);

    const api = await import('./api');
    expect(api.DEMO_MODE).toBe(true);

    const whatsapp = await api.getWhatsAppStatus();
    expect(whatsapp).toMatchObject({ ok: true, source: 'demo' });
    expect(whatsapp.data.detail).toContain('Sessão demo');

    const ai = await api.getAiStatus();
    expect(ai).toMatchObject({ ok: true, source: 'demo' });
    expect(ai.data.version).toBe('demo');

    const answer = await api.askAssistant('Qual a regra de caução?');
    expect(answer).toMatchObject({ ok: true, source: 'demo' });
    expect(answer.data.answer).toContain('R$ 1.500,00');

    vi.useFakeTimers();
    try {
      const pending = api.analyzePanelPhoto(vehicle, 0);
      await vi.runAllTimersAsync();
      const analysis = await pending;
      expect(analysis).toMatchObject({
        ...mockPanelReading(vehicle, 0),
        source: 'demo',
        attempts: 1,
      });
    } finally {
      vi.useRealTimers();
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
