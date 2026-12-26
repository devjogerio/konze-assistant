import type { WhatsAppConnection, WhatsAppErrorCode, WhatsAppStatus } from '@konze/contracts';
import { whatsAppConnectionSchema } from '@konze/contracts';

import { normalizePhone } from './phone';
import { WhatsAppError, WhatsAppNotConfiguredError, type WhatsAppProvider } from './types';

interface CloudApiProviderOptions {
  readonly phoneNumberId?: string;
  readonly accessToken?: string;
  readonly apiVersion?: string;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Classifica um erro da Cloud API para decidir se vale retry.
 * - 401/403: authentication_error (não retry)
 * - 429: rate_limit (retry)
 * - 400 com telefone inválido: phone_invalid (não retry)
 * - 404 com template: template_not_found (não retry)
 * - 5xx: server_error (retry)
 * - demais: unknown (retry se for de rede)
 */
export function classifyError(error: unknown): WhatsAppError {
  const statusCode =
    error instanceof Response
      ? error.status
      : typeof error === 'object' && error !== null && 'status' in error
        ? Number((error as { readonly status?: unknown }).status)
        : undefined;
  const message = error instanceof Error ? error.message : String(error ?? 'Erro desconhecido.');

  let code: WhatsAppErrorCode = 'unknown';
  let retryable = false;
  const httpStatus = statusCode ?? 500;

  if (statusCode === 401 || statusCode === 403) {
    code = 'authentication_error';
    retryable = false;
  } else if (statusCode === 429) {
    code = 'rate_limit';
    retryable = true;
  } else if ((statusCode === 400 || statusCode === undefined) && /phone|recipient/i.test(message)) {
    code = 'phone_invalid';
    retryable = false;
  } else if ((statusCode === 404 || statusCode === undefined) && /template/i.test(message)) {
    code = 'template_not_found';
    retryable = false;
  } else if (statusCode !== undefined && statusCode >= 500) {
    code = 'server_error';
    retryable = true;
  } else if (statusCode === undefined) {
    // Erro de rede / sem resposta HTTP: tratamos como retryável.
    code = 'unknown';
    retryable = true;
  }

  return new WhatsAppError(message, code, retryable, httpStatus);
}

interface CloudApiSendTemplateOptions {
  readonly to: string;
  readonly templateName: string;
  readonly languageCode: string;
  readonly components?: Array<{ readonly type: string; readonly text?: string }>;
}

/** Adaptador da WhatsApp Cloud API oficial (Meta). */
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

  const baseUrl = options.phoneNumberId
    ? `https://graph.facebook.com/${apiVersion}/${options.phoneNumberId}`
    : null;

  async function request(
    path: string,
    init: RequestInit,
  ): Promise<{ readonly ok: boolean; readonly status: number; readonly json: unknown }> {
    if (!configured || !baseUrl) {
      throw new WhatsAppNotConfiguredError('Cloud API sem WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN.');
    }
    const response = await fetchImpl(`${baseUrl}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${options.accessToken}`,
        'content-type': 'application/json',
        ...init.headers,
      },
    });
    let json: unknown;
    try {
      json = await response.json();
    } catch {
      json = null;
    }
    return { ok: response.ok, status: response.status, json };
  }

  return {
    name: 'cloud_api',
    status,
    async start(): Promise<void> {
      // A Cloud API é stateless: não há sessão de navegador para iniciar.
    },
    async sendText(toPhone: string, text: string): Promise<void> {
      const body = text.trim();
      if (!body) {
        throw new Error('Mensagem vazia.');
      }
      const result = await request('/messages', {
        method: 'POST',
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: normalizePhone(toPhone),
          type: 'text',
          text: { body, preview_url: false },
        }),
      });
      if (!result.ok) {
        throw classifyError(result);
      }
    },
    async sendTemplate(input: CloudApiSendTemplateOptions): Promise<void> {
      if (!configured) {
        throw new WhatsAppNotConfiguredError(
          'Cloud API sem WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN.',
        );
      }
      const to = normalizePhone(input.to);
      const components = (input.components ?? []).map((component) => ({
        type: component.type,
        ...(component.text ? { text: component.text } : {}),
      }));
      const result = await request('/messages', {
        method: 'POST',
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'template',
          template: {
            name: input.templateName,
            language: { code: input.languageCode },
            ...(components.length ? { components } : {}),
          },
        }),
      });
      if (!result.ok) {
        throw classifyError(result);
      }
    },
    async verifyConnection(): Promise<WhatsAppConnection> {
      const now = new Date().toISOString();
      if (!configured || !baseUrl) {
        return whatsAppConnectionSchema.parse({
          provider: 'cloud_api',
          connected: false,
          detail: 'Credenciais da Cloud API não configuradas.',
          lastCheckedAt: now,
        });
      }
      try {
        const result = await request('', { method: 'GET' });
        const connected = result.ok;
        return whatsAppConnectionSchema.parse({
          provider: 'cloud_api',
          connected,
          detail: connected
            ? 'Conexão com a Cloud API verificada com sucesso.'
            : `Cloud API respondeu HTTP ${result.status}.`,
          lastCheckedAt: now,
        });
      } catch (error) {
        const classified = classifyError(error);
        return whatsAppConnectionSchema.parse({
          provider: 'cloud_api',
          connected: false,
          detail: classified.message,
          lastCheckedAt: now,
        });
      }
    },
    async stop(): Promise<void> {
      // Nada a encerrar.
    },
  };
}
