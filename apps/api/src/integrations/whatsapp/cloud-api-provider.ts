import type { WhatsAppStatus } from '@konze/contracts';

import { normalizePhone } from './phone';
import { WhatsAppNotConfiguredError, type WhatsAppProvider } from './types';

interface CloudApiProviderOptions {
  readonly phoneNumberId?: string;
  readonly accessToken?: string;
  readonly apiVersion?: string;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Adaptador da WhatsApp Cloud API oficial (Meta). Envia texto por número já aprovado;
 * templates, mídia e webhook entram na Fase 1 (KZ-301..KZ-304).
 */
export function createCloudApiProvider(options: CloudApiProviderOptions): WhatsAppProvider {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiVersion = options.apiVersion ?? 'v21.0';
  const configured = Boolean(options.phoneNumberId && options.accessToken);

  const status = (): WhatsAppStatus => ({
    provider: 'cloud_api',
    state: configured ? 'connecting' : 'disconnected',
    detail: configured
      ? 'Credenciais presentes; verificação ativa de conexão entra na Fase 1.'
      : 'Credenciais da Cloud API não configuradas.',
    session: null,
    qr: null,
  });

  return {
    name: 'cloud_api',
    status,
    async start(): Promise<void> {
      // A Cloud API é stateless: não há sessão de navegador para iniciar.
    },
    async sendText(toPhone: string, text: string): Promise<void> {
      if (!configured) {
        throw new WhatsAppNotConfiguredError(
          'Cloud API sem WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN.',
        );
      }
      const body = text.trim();
      if (!body) {
        throw new Error('Mensagem vazia.');
      }
      const response = await fetchImpl(
        `https://graph.facebook.com/${apiVersion}/${options.phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${options.accessToken}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: normalizePhone(toPhone),
            type: 'text',
            text: { body, preview_url: false },
          }),
        },
      );
      if (!response.ok) {
        throw new Error(`Cloud API respondeu HTTP ${response.status}.`);
      }
    },
    async stop(): Promise<void> {
      // Nada a encerrar.
    },
  };
}
