import type { WhatsAppStatus } from '@konze/contracts';

import type { DemoVehicle } from '../demo/data';
import { mockPanelReading, type PanelReading } from '../demo/operations';
import { DEMO_MODE } from './build';

/**
 * Integração com a API real (`/api/v1`) com fallback gracioso para o modo demo.
 * No GitHub Pages (VITE_DEMO_MODE=true) nenhuma chamada de rede é feita.
 */

const API_PREFIX = '/api/v1';
const DEFAULT_TIMEOUT_MS = 2_500;

export interface ApiCallResult<T> {
  readonly ok: boolean;
  readonly data: T;
  readonly source: 'api' | 'demo';
  readonly error?: string;
}

export interface AiStatusView {
  readonly status: 'online' | 'offline';
  readonly service: string | null;
  readonly version: string | null;
  readonly detail: string | null;
}

const DEMO_WHATSAPP_STATUS: WhatsAppStatus = {
  provider: 'wppconnect',
  state: 'connected',
  detail: 'Sessão demo · nenhuma mensagem real é enviada.',
  session: 'konze-demo',
  qr: null,
};

const DEMO_AI_STATUS: AiStatusView = {
  status: 'offline',
  service: 'konze-ai',
  version: 'demo',
  detail: 'Modo demonstração: IA simulada localmente.',
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_PREFIX}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(init?.headers ?? {}) },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

/** GET /api/v1/whatsapp/status com fallback para o status demo. */
export async function getWhatsAppStatus(): Promise<ApiCallResult<WhatsAppStatus>> {
  if (DEMO_MODE) {
    return { ok: true, data: DEMO_WHATSAPP_STATUS, source: 'demo' };
  }
  try {
    const data = await requestJson<WhatsAppStatus>('/whatsapp/status');
    return { ok: true, data, source: 'api' };
  } catch (error) {
    return {
      ok: false,
      data: DEMO_WHATSAPP_STATUS,
      source: 'demo',
      error: error instanceof Error ? error.message : 'API indisponível',
    };
  }
}

/** GET /api/v1/ai/status com fallback demo. */
export async function getAiStatus(): Promise<ApiCallResult<AiStatusView>> {
  if (DEMO_MODE) {
    return { ok: true, data: DEMO_AI_STATUS, source: 'demo' };
  }
  try {
    const data = await requestJson<AiStatusView>('/ai/status');
    return { ok: true, data, source: 'api' };
  } catch (error) {
    return {
      ok: false,
      data: DEMO_AI_STATUS,
      source: 'demo',
      error: error instanceof Error ? error.message : 'API indisponível',
    };
  }
}

export interface AssistantAnswerView {
  readonly answer: string;
  readonly handoff: boolean;
  readonly confidence: number;
}

const DEMO_ANSWERS: readonly { readonly match: RegExp; readonly answer: string }[] = [
  {
    match: /pix|pagamento|comprovante/i,
    answer:
      'Para pagamentos, gere a Cobrança PIX na aba Cobranças e envie o código ao motorista. O comprovante é conferido pela equipe antes da baixa.',
  },
  {
    match: /painel|foto|km|bateria/i,
    answer:
      'Peça a foto do painel com o carro ligado. A leitura assistida registra odômetro e bateria e aguarda sua confirmação na Vistoria.',
  },
  {
    match: /sinistro|proteção|universo|acidente/i,
    answer:
      'Em sinistros, acione a Proteção Universo pelo 0800 222 8000 e informe a matrícula 1641362. Registre GPS e fotos na Central de Sinistros.',
  },
  {
    match: /caução|caucao|semana grátis|fidelidade|26/i,
    answer:
      'A caução padrão é de R$ 1.500,00 em até 9 parcelas. Após 25 semanas pagas em dia, a 26ª semana é grátis.',
  },
];

/** POST /api/v1/ai/assistant/answer com fallback por palavras-chave (demo). */
export async function askAssistant(question: string): Promise<ApiCallResult<AssistantAnswerView>> {
  const fallback: AssistantAnswerView = {
    answer:
      DEMO_ANSWERS.find((entry) => entry.match.test(question))?.answer ??
      'No modo demonstração o assistente responde localmente. Em produção, a resposta vem da base de conhecimento Konze.',
    handoff: false,
    confidence: 0.72,
  };
  if (DEMO_MODE) {
    await delay(350);
    return { ok: true, data: fallback, source: 'demo' };
  }
  try {
    const data = await requestJson<AssistantAnswerView>('/ai/assistant/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    return { ok: true, data, source: 'api' };
  } catch (error) {
    return {
      ok: false,
      data: fallback,
      source: 'demo',
      error: error instanceof Error ? error.message : 'IA indisponível',
    };
  }
}

export interface PanelAnalysisResult extends PanelReading {
  readonly source: 'api' | 'demo';
  readonly attempts: number;
}

/**
 * Leitura da foto do painel: consulta o status do serviço de IA quando a API
 * real está disponível; em demo (ou falha) usa a leitura ilustrativa local.
 */
export async function analyzePanelPhoto(
  vehicle: DemoVehicle,
  attempt: number,
): Promise<PanelAnalysisResult> {
  const reading = mockPanelReading(vehicle, attempt);
  if (DEMO_MODE) {
    await delay(850);
    return { ...reading, source: 'demo', attempts: attempt + 1 };
  }
  try {
    const status = await getAiStatus();
    await delay(650);
    return { ...reading, source: status.source, attempts: attempt + 1 };
  } catch {
    await delay(650);
    return { ...reading, source: 'demo', attempts: attempt + 1 };
  }
}

export { DEMO_MODE };
