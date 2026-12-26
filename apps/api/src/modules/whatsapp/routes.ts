import { createHmac, timingSafeEqual } from 'node:crypto';
import { PassThrough } from 'node:stream';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { loadApiEnv } from '../../config/env';
import type { WhatsAppWebhookService } from './service';

/**
 * Captura o corpo bruto antes do parser de JSON e o expõe em
 * request._rawBody para validar a assinatura HMAC (X-Hub-Signature-256)
 * do webhook do WhatsApp sobre os bytes exatos recebidos.
 */
function captureRawBody(app: FastifyInstance): void {
  app.addHook('onRequest', async (request: FastifyRequest) => {
    const raw = request.raw;
    const originalHeaders = raw.headers;
    const chunks: Buffer[] = [];
    for await (const chunk of raw as unknown as AsyncIterable<Buffer>) {
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks);
    const stream = new PassThrough();
    Object.defineProperty(stream, 'headers', {
      value: originalHeaders,
      enumerable: true,
      configurable: true,
    });
    stream.end(rawBody);
    (request as unknown as { _rawBody?: Buffer })._rawBody = rawBody;
    (request as unknown as { raw: unknown }).raw = stream as unknown as FastifyRequest['raw'];
  });
}

/** Valida a assinatura `sha256=<hex>` do X-Hub-Signature-256 em tempo constante. */
function isValidSignature(signature: string | undefined, rawBody: Buffer, secret: string): boolean {
  if (!signature) {
    return false;
  }
  const hash = signature.startsWith('sha256=') ? signature.slice(7) : signature;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  if (!hash || hash.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(hash), Buffer.from(expected));
}

/** Extrai mensagens de texto do payload do webhook da Meta. */
function extractMessages(payload: unknown): Array<{
  readonly from: string;
  readonly waMessageId: string;
  readonly messageType: string;
  readonly body: string | null;
  readonly timestamp: string | null;
}> {
  const entries = (payload as { readonly entry?: readonly unknown[] })?.entry ?? [];
  const messages: Array<{
    readonly from: string;
    readonly waMessageId: string;
    readonly messageType: string;
    readonly body: string | null;
    readonly timestamp: string | null;
  }> = [];
  for (const entry of entries) {
    const changes = (entry as { readonly changes?: readonly unknown[] })?.changes ?? [];
    for (const change of changes) {
      const value = (change as { readonly value?: unknown })?.value;
      const rawMessages = (value as { readonly messages?: readonly unknown[] })?.messages ?? [];
      for (const rawMessage of rawMessages) {
        const message = rawMessage as {
          readonly from?: string;
          readonly id?: string;
          readonly timestamp?: string;
          readonly type?: string;
          readonly text?: { readonly body?: string };
        };
        if (!message.from || !message.id) {
          continue;
        }
        messages.push({
          from: message.from,
          waMessageId: message.id,
          messageType: message.type ?? 'text',
          body: message.text?.body ?? null,
          timestamp: message.timestamp ?? null,
        });
      }
    }
  }
  return messages;
}

/** Registra as rotas do webhook do WhatsApp sob `/api/v1/webhooks/whatsapp`. */
export function registerWhatsAppWebhookRoutes(
  app: FastifyInstance,
  service: WhatsAppWebhookService,
): void {
  captureRawBody(app);

  app.get('/webhooks/whatsapp', async (request: FastifyRequest, reply: FastifyReply) => {
    const env = loadApiEnv();
    const query = request.query as {
      readonly 'hub.mode'?: string;
      readonly 'hub.verify_token'?: string;
      readonly 'hub.challenge'?: string;
    };
    const token = env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    if (
      query['hub.mode'] === 'subscribe' &&
      query['hub.verify_token'] &&
      token &&
      query['hub.verify_token'] === token
    ) {
      return reply
        .code(200)
        .header('content-type', 'text/plain')
        .send(query['hub.challenge'] ?? '');
    }
    return reply.code(403).send({ code: 'FORBIDDEN', message: 'Token de verificação inválido.' });
  });

  app.post('/webhooks/whatsapp', async (request: FastifyRequest, reply: FastifyReply) => {
    const env = loadApiEnv();
    const secret = env.WHATSAPP_APP_SECRET;
    const signature = request.headers['x-hub-signature-256'] as string | undefined;
    const rawBody = (request as unknown as { _rawBody?: Buffer })._rawBody ?? Buffer.alloc(0);

    if (!secret || !isValidSignature(signature, rawBody, secret)) {
      return reply
        .code(401)
        .send({ code: 'UNAUTHORIZED', message: 'Assinatura do webhook inválida.' });
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return reply.code(400).send({ code: 'VALIDATION_ERROR', message: 'Payload inválido.' });
    }

    let processed = 0;
    try {
      for (const message of extractMessages(payload)) {
        await service.processInbound(message);
        processed += 1;
      }
    } catch (error) {
      request.log.error(error, 'Erro ao processar webhook do WhatsApp.');
      return reply.code(500).send({ code: 'SERVER_ERROR', message: (error as Error).message });
    }
    return reply.code(200).send({ status: 'ok', processed });
  });
}
