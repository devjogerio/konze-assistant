import { createHmac } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildApp, API_PREFIX } from '../../app';
import { registerWhatsAppWebhookRoutes } from './routes';
import { createWhatsAppWebhookService } from './service';
import type { WhatsAppWebhookService } from './service';
import type { WhatsAppRepository } from './repository';
import type { Conversation, Message } from '@konze/contracts';

const openApps: FastifyInstance[] = [];

beforeEach(() => {
  process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN = 'verify-token-teste';
  process.env.WHATSAPP_APP_SECRET = 'app-secret-teste';
});

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
  delete process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  delete process.env.WHATSAPP_APP_SECRET;
});

function makeConversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: crypto.randomUUID(),
    phoneE164: '+5511999999999',
    driverId: null,
    lastMessageAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: crypto.randomUUID(),
    conversationId: crypto.randomUUID(),
    waMessageId: `wamid:${crypto.randomUUID()}`,
    direction: 'inbound',
    messageType: 'text',
    body: 'Oi, tudo bem?',
    payload: {},
    sentAt: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeWhatsAppRepository(
  existing: { conversations: Conversation[]; messages: Message[] } = {
    conversations: [],
    messages: [],
  },
): WhatsAppRepository {
  const conversations = new Map<string, Conversation>(existing.conversations.map((c) => [c.id, c]));
  const byPhone = new Map<string, string>(existing.conversations.map((c) => [c.phoneE164, c.id]));
  const messages = new Map<string, Message>(existing.messages.map((m) => [m.id, m]));
  const byWaMessageId = new Map<string, string>(
    existing.messages.filter((m) => m.waMessageId).map((m) => [m.waMessageId!, m.id]),
  );
  return {
    async findConversationByPhone(phoneE164: string): Promise<Conversation | null> {
      const id = byPhone.get(phoneE164);
      return id ? conversations.get(id)! : null;
    },
    async createConversation(input: {
      readonly phoneE164: string;
      readonly driverId: string | null;
    }): Promise<Conversation> {
      const conversation: Conversation = {
        ...makeConversation(),
        id: crypto.randomUUID(),
        phoneE164: input.phoneE164,
        driverId: input.driverId ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      conversations.set(conversation.id, conversation);
      byPhone.set(conversation.phoneE164, conversation.id);
      return conversation;
    },
    async findMessageByWaMessageId(waMessageId: string): Promise<Message | null> {
      const id = byWaMessageId.get(waMessageId);
      return id ? messages.get(id)! : null;
    },
    async createMessage(input: {
      readonly conversationId: string;
      readonly waMessageId: string | null;
      readonly direction: 'inbound' | 'outbound';
      readonly messageType: string;
      readonly body: string | null;
      readonly sentAt: Date | null;
    }): Promise<Message> {
      const message: Message = {
        ...makeMessage(),
        id: crypto.randomUUID(),
        conversationId: input.conversationId,
        waMessageId: input.waMessageId ?? null,
        direction: input.direction,
        messageType: input.messageType,
        body: input.body,
        sentAt: input.sentAt ? new Date(input.sentAt).toISOString() : null,
        createdAt: new Date().toISOString(),
      };
      messages.set(message.id, message);
      if (message.waMessageId) {
        byWaMessageId.set(message.waMessageId, message.id);
      }
      return message;
    },
    async touchConversation(params: {
      readonly id: string;
      readonly lastMessageAt: Date;
    }): Promise<void> {
      const conversation = conversations.get(params.id);
      if (conversation) {
        conversations.set(params.id, {
          ...conversation,
          lastMessageAt: params.lastMessageAt.toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    },
  } as unknown as WhatsAppRepository;
}

function appWith(repository: WhatsAppRepository = makeWhatsAppRepository()): {
  app: FastifyInstance;
  service: WhatsAppWebhookService;
} {
  const app = buildApp();
  openApps.push(app);
  const service = createWhatsAppWebhookService(repository);
  app.register(
    async (instance) => {
      registerWhatsAppWebhookRoutes(instance, service);
    },
    { prefix: API_PREFIX },
  );
  return { app, service };
}

function sign(rawBody: string, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
}

function webhookPayload(
  messages: Array<{
    readonly from: string;
    readonly id: string;
    readonly body?: string;
  }>,
): string {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        changes: [
          {
            value: {
              messaging_product: 'whatsapp',
              messages: messages.map((m) => ({
                from: m.from,
                id: m.id,
                timestamp: '2026-12-26T10:00:00Z',
                type: 'text',
                text: { body: m.body ?? '' },
              })),
            },
          },
        ],
      },
    ],
  });
}

describe('GET /webhooks/whatsapp (verificação da Meta)', () => {
  it('devolve o desafio quando o token de verificação confere', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/webhooks/whatsapp',
      query: {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'verify-token-teste',
        'hub.challenge': 'challenge-abc',
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/plain');
    expect(response.payload).toBe('challenge-abc');
  });

  it('recusa sem token de verificação configurado', async () => {
    delete process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    const { app } = appWith();
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/webhooks/whatsapp',
      query: {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'verify-token-teste',
        'hub.challenge': 'challenge-abc',
      },
    });
    expect(response.statusCode).toBe(403);
  });

  it('recusa token de verificação divergente', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/webhooks/whatsapp',
      query: {
        'hub.mode': 'subscribe',
        'hub.verify_token': 'token-errado',
        'hub.challenge': 'challenge-abc',
      },
    });
    expect(response.statusCode).toBe(403);
  });
});

describe('POST /webhooks/whatsapp (mensagens inbound)', () => {
  const from = '+5511999999999';

  it('aceita assinatura válida e persiste conversa e mensagem', async () => {
    const { app, service } = appWith();
    const raw = webhookPayload([{ from, id: 'wamid:1', body: 'Oi' }]);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers: {
        'content-type': 'application/json',
        'x-hub-signature-256': sign(raw, 'app-secret-teste'),
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', processed: 1 });
    expect(service).toBeDefined();
  });

  it('não duplica mensagem com mesmo wa_message_id', async () => {
    const repository = makeWhatsAppRepository();
    const { app } = appWith(repository);
    const raw = webhookPayload([{ from, id: 'wamid:dup', body: 'Oi' }]);
    const headers = {
      'content-type': 'application/json',
      'x-hub-signature-256': sign(raw, 'app-secret-teste'),
    };
    await app.inject({ method: 'POST', url: '/api/v1/webhooks/whatsapp', body: raw, headers });
    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers,
    });
    expect(second.statusCode).toBe(200);
    expect(second.json()).toMatchObject({ processed: 1 });
  });

  it('rejeita assinatura inválida', async () => {
    const { app } = appWith();
    const raw = webhookPayload([{ from, id: 'wamid:2', body: 'Oi' }]);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers: {
        'content-type': 'application/json',
        'x-hub-signature-256': 'sha256=invalido',
      },
    });
    expect(response.statusCode).toBe(401);
  });

  it('rejeita ausência de assinatura quando segredo está configurado', async () => {
    const { app } = appWith();
    const raw = webhookPayload([{ from, id: 'wamid:3', body: 'Oi' }]);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers: { 'content-type': 'application/json' },
    });
    expect(response.statusCode).toBe(401);
  });

  it('rejeita payload malformado mesmo com assinatura válida', async () => {
    const { app } = appWith();
    const raw = '{não é json';
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers: {
        'content-type': 'application/json',
        'x-hub-signature-256': sign(raw, 'app-secret-teste'),
      },
    });
    expect(response.statusCode).toBe(400);
  });

  it('retorna 200 sem processar quando não há mensagens no webhook', async () => {
    const { app } = appWith();
    const raw = webhookPayload([]);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/whatsapp',
      body: raw,
      headers: {
        'content-type': 'application/json',
        'x-hub-signature-256': sign(raw, 'app-secret-teste'),
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', processed: 0 });
  });
});
