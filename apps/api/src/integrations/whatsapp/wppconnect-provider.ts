import { resolve } from 'node:path';

import type { WhatsAppState, WhatsAppStatus } from '@konze/contracts';

import { toWhatsAppChatId } from './phone';
import { WhatsAppNotConfiguredError, type WhatsAppProvider } from './types';

interface MinimalWppClient {
  sendText(to: string, content: string): Promise<unknown>;
  close(): Promise<unknown>;
}

type WppCreate = (options: Record<string, unknown>) => Promise<MinimalWppClient>;

export interface WppConnectProviderOptions {
  readonly session: string;
  readonly folder: string;
  readonly headless: boolean;
  readonly chromePath?: string;
  /** Injeção usada nos testes para não abrir navegador nem tocar no WhatsApp real. */
  readonly createFactory?: WppCreate;
  /** Recebe o QR em ASCII para exibição no terminal (npm run whatsapp:login). */
  readonly onQr?: (asciiQr: string) => void;
}

/** Traduz os status do WPPConnect para os estados públicos do contrato. */
export function mapWppStatus(statusSession: string): { state: WhatsAppState; detail: string } {
  const status = statusSession.toLowerCase();
  if (['islogged', 'isonline', 'inchat'].includes(status)) {
    return { state: 'connected', detail: 'Sessão conectada.' };
  }
  if (status === 'qrreadsuccess') {
    return { state: 'connecting', detail: 'QR Code lido; concluindo login.' };
  }
  if (status === 'qrreaderror') {
    return { state: 'error', detail: 'Falha ao ler o QR Code.' };
  }
  if (status === 'notlogged' || status === 'waitinglogin' || status.startsWith('qrreadattempt')) {
    return { state: 'qr_pending', detail: 'Aguardando leitura do QR Code.' };
  }
  if (
    ['browserclose', 'serverclose', 'disconnectedmobile', 'desconnectedmobile'].includes(status)
  ) {
    return { state: 'disconnected', detail: `Conexão encerrada (${statusSession}).` };
  }
  if (status === 'qrtimeout') {
    return { state: 'disconnected', detail: 'QR Code expirou; gere um novo pareamento.' };
  }
  return { state: 'connecting', detail: `Status: ${statusSession}` };
}

async function loadCreateFactory(): Promise<WppCreate> {
  const imported = (await import('@wppconnect-team/wppconnect')) as unknown as {
    create?: WppCreate;
    default?: { create?: WppCreate };
  };
  const factory = imported.create ?? imported.default?.create;
  if (!factory) {
    throw new WhatsAppNotConfiguredError('Pacote @wppconnect-team/wppconnect sem create().');
  }
  return factory;
}

function toQrDataUrl(base64Qr: string, fullQr?: string | null): string | null {
  if (fullQr) {
    return fullQr;
  }
  if (!base64Qr) {
    return null;
  }
  return base64Qr.startsWith('data:') ? base64Qr : `data:image/png;base64,${base64Qr}`;
}

/**
 * Provedor experimental via WhatsApp Web (WPPConnect). Exige um número dedicado e
 * aceite explícito de risco (ADR 0003); a sessão fica em `folder`, fora do Git.
 */
export function createWppConnectProvider(options: WppConnectProviderOptions): WhatsAppProvider {
  let client: MinimalWppClient | null = null;
  let starting: Promise<void> | null = null;
  let state: WhatsAppState = 'disconnected';
  let detail: string | null = 'Sessão não iniciada.';
  let qr: string | null = null;

  const status = (): WhatsAppStatus => ({
    provider: 'wppconnect',
    state,
    detail,
    session: options.session,
    qr: state === 'qr_pending' ? qr : null,
  });

  async function start(): Promise<void> {
    if (state === 'connected' && client) {
      return;
    }
    if (starting) {
      return starting;
    }
    state = 'connecting';
    detail = 'Iniciando sessão do WhatsApp...';
    qr = null;

    starting = (async () => {
      try {
        const createFactory = options.createFactory ?? (await loadCreateFactory());
        client = await createFactory({
          session: options.session,
          headless: options.headless,
          useChrome: Boolean(options.chromePath),
          waitForLogin: true,
          logQR: false,
          updatesLog: false,
          autoClose: 0,
          folderNameToken: resolve(options.folder),
          catchQR: (
            base64Qr: string,
            asciiQr: string,
            _attempt: number,
            fullQr?: string | null,
          ) => {
            qr = toQrDataUrl(base64Qr, fullQr);
            state = 'qr_pending';
            detail = 'Aguardando leitura do QR Code no WhatsApp.';
            options.onQr?.(asciiQr ?? '');
          },
          statusFind: (statusSession: string) => {
            const mapped = mapWppStatus(statusSession);
            state = mapped.state;
            detail = mapped.detail;
            if (mapped.state !== 'qr_pending') {
              qr = null;
            }
          },
          puppeteerOptions: options.chromePath ? { executablePath: options.chromePath } : {},
        });
        state = 'connected';
        detail = 'Sessão conectada.';
        qr = null;
      } catch (error) {
        state = 'error';
        qr = null;
        detail = error instanceof Error ? error.message : 'Falha ao iniciar a sessão.';
        throw error;
      } finally {
        starting = null;
      }
    })();

    return starting;
  }

  return {
    name: 'wppconnect',
    status,
    start,
    async sendText(toPhone: string, text: string): Promise<void> {
      const chatId = toWhatsAppChatId(toPhone);
      const body = text.trim();
      if (!body) {
        throw new Error('Mensagem vazia.');
      }
      await start();
      if (!client) {
        throw new WhatsAppNotConfiguredError('Sessão do WhatsApp não iniciada.');
      }
      await client.sendText(chatId, body);
    },
    async stop(): Promise<void> {
      const current = client;
      client = null;
      if (current) {
        try {
          await current.close();
        } catch {
          // Encerrar o navegador é best-effort; o processo pode já ter caído.
        }
      }
      state = 'disconnected';
      detail = 'Sessão encerrada.';
      qr = null;
    },
  };
}
