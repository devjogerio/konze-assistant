import {
  aiHealthSchema,
  assistantAnswerSchema,
  type AiServiceStatus,
  type AssistantAnswer,
} from '@konze/contracts';

export interface AiClient {
  readonly configured: boolean;
  status(): Promise<AiServiceStatus>;
  ask(question: string): Promise<AssistantAnswer>;
}

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiUnavailableError';
  }
}

interface AiClientOptions {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 4_000;

/**
 * Cliente HTTP para o serviço Python (services/ai). Falhas viram status offline ou
 * AiUnavailableError; o serviço é auxiliar e nunca deve derrubar a API principal.
 */
export function createAiClient(options: AiClientOptions = {}): AiClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl?.replace(/\/$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const offline = (detail: string): AiServiceStatus => ({
    status: 'offline',
    configured: Boolean(baseUrl),
    service: null,
    version: null,
    detail,
  });

  async function request(path: string, init?: RequestInit): Promise<unknown> {
    if (!baseUrl) {
      throw new AiUnavailableError('AI_SERVICE_URL não configurada.');
    }
    const response = await fetchImpl(`${baseUrl}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      throw new AiUnavailableError(`Serviço Python respondeu HTTP ${response.status}.`);
    }
    return response.json();
  }

  return {
    configured: Boolean(baseUrl),

    async status(): Promise<AiServiceStatus> {
      if (!baseUrl) {
        return offline('AI_SERVICE_URL não configurada.');
      }
      try {
        const health = aiHealthSchema.parse(await request('/health'));
        return {
          status: 'online',
          configured: true,
          service: health.service,
          version: health.version,
          detail: null,
        };
      } catch (error) {
        return offline(error instanceof Error ? error.message : 'Falha ao consultar o serviço.');
      }
    },

    async ask(question: string): Promise<AssistantAnswer> {
      try {
        const payload = await request('/v1/assistant/answer', {
          method: 'POST',
          body: JSON.stringify({ question }),
        });
        return assistantAnswerSchema.parse(payload);
      } catch (error) {
        if (error instanceof AiUnavailableError) {
          throw error;
        }
        throw new AiUnavailableError(
          error instanceof Error ? error.message : 'Falha ao consultar o atendimento.',
        );
      }
    },
  };
}
