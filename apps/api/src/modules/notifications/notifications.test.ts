import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../app';
import { registerNotificationsRoutes } from './routes';
import { createNotificationsService } from './service';
import type { NotificationsServiceDeps } from './service';
import type { NotificationRepository } from './repository';
import type {
  InsertOutboxNotificationInput,
  NotificationStatus,
  OutboxNotification,
} from '@konze/contracts';

const openApps: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

function makeNotification(overrides: Partial<OutboxNotification> = {}): OutboxNotification {
  return {
    id: crypto.randomUUID(),
    channel: 'whatsapp',
    recipientPhoneE164: '+5511999999999',
    templateKey: 'billing_saturday_charge',
    payload: {},
    scheduledFor: new Date().toISOString(),
    status: 'pending',
    attempts: 0,
    lastError: null,
    sentAt: null,
    idempotencyKey: `notif:${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeNotificationRepository(existing: OutboxNotification[] = []): NotificationRepository {
  const notifications = new Map<string, OutboxNotification>(existing.map((n) => [n.id, n]));
  const idempotencyKeys = new Map(existing.map((n) => [n.idempotencyKey ?? '', n.id]));
  return {
    async findById(id: string): Promise<OutboxNotification | null> {
      return notifications.get(id) ?? null;
    },
    async findByIdempotencyKey(key: string): Promise<OutboxNotification | null> {
      const id = idempotencyKeys.get(key);
      return id ? notifications.get(id)! : null;
    },
    async findAll(params: {
      readonly page: number;
      readonly pageSize: number;
      readonly status?: NotificationStatus | null;
    }): Promise<{
      readonly items: readonly OutboxNotification[];
      readonly total: number;
    }> {
      let items = Array.from(notifications.values());
      if (params.status) {
        items = items.filter((n) => n.status === params.status);
      }
      const total = items.length;
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      items = items.slice((page - 1) * pageSize, page * pageSize);
      return { items, total };
    },
    async findPending(_params: { readonly limit: number }): Promise<readonly OutboxNotification[]> {
      return Array.from(notifications.values()).filter((n) => n.status === 'pending');
    },
    async create(input: InsertOutboxNotificationInput): Promise<OutboxNotification> {
      const notification: OutboxNotification = {
        ...makeNotification(),
        id: crypto.randomUUID(),
        recipientPhoneE164: input.recipientPhoneE164,
        templateKey: input.templateKey,
        payload: input.payload,
        scheduledFor: input.scheduledFor,
        idempotencyKey: input.idempotencyKey,
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      notifications.set(notification.id, notification);
      idempotencyKeys.set(input.idempotencyKey, notification.id);
      return notification;
    },
    async updateStatus(
      id: string,
      input: {
        readonly status?: NotificationStatus;
        readonly sentAt?: string | null;
        readonly lastError?: string | null;
      },
    ): Promise<OutboxNotification> {
      const existing = notifications.get(id);
      if (!existing) {
        throw new Error('Notificação não encontrada.');
      }
      const updated: OutboxNotification = {
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      if (input.sentAt !== undefined) {
        updated.sentAt = input.sentAt ?? null;
      }
      if (input.lastError !== undefined) {
        updated.lastError = input.lastError ?? null;
      }
      notifications.set(id, updated);
      return updated;
    },
    async incrementAttempts(id: string): Promise<void> {
      const existing = notifications.get(id);
      if (!existing) {
        return;
      }
      const updated: OutboxNotification = {
        ...existing,
        attempts: existing.attempts + 1,
        updatedAt: new Date().toISOString(),
      };
      notifications.set(id, updated);
    },
  } as unknown as NotificationRepository;
}

function appWith(deps: Partial<NotificationsServiceDeps> = {}): {
  app: FastifyInstance;
  sendText: (to: string, text: string) => Promise<void>;
} {
  const app = buildApp();
  openApps.push(app);
  const sentMessages: Array<{ to: string; text: string }> = [];
  const sendText = async (to: string, text: string): Promise<void> => {
    sentMessages.push({ to, text });
  };
  registerNotificationsRoutes(
    app,
    createNotificationsService({
      repository: deps.repository ?? makeNotificationRepository(),
      sendText: deps.sendText ?? sendText,
    }),
  );
  return { app, sendText };
}

describe('POST /notifications/outbox', () => {
  it('cria uma notificação com chave de idempotência', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/notifications/outbox',
      payload: {
        recipientPhoneE164: '+5511999999999',
        templateKey: 'billing_saturday_charge',
        scheduledFor: new Date().toISOString(),
        idempotencyKey: 'invoice:1:charge',
      },
    });
    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.idempotencyKey).toBe('invoice:1:charge');
    expect(body.status).toBe('pending');
    expect(body.attempts).toBe(0);
  });

  it('não duplica notificação com mesma chave de idempotência', async () => {
    const { app } = appWith();
    const payload = {
      recipientPhoneE164: '+5511999999999',
      templateKey: 'billing_saturday_charge',
      scheduledFor: new Date().toISOString(),
      idempotencyKey: 'invoice:1:charge',
    };
    const first = await app.inject({
      method: 'POST',
      url: '/notifications/outbox',
      payload,
    });
    expect(first.statusCode).toBe(201);
    const second = await app.inject({
      method: 'POST',
      url: '/notifications/outbox',
      payload,
    });
    expect(second.statusCode).toBe(201);
    expect(second.json().id).toBe(first.json().id);
  });

  it('rejeita dados inválidos', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/notifications/outbox',
      payload: {
        recipientPhoneE164: '',
        templateKey: '',
        scheduledFor: '',
        idempotencyKey: '',
      },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('GET /notifications/outbox', () => {
  it('lista notificações com paginação', async () => {
    const seed = Array.from({ length: 5 }, () => makeNotification());
    const repository = makeNotificationRepository(seed);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'GET',
      url: '/notifications/outbox?page=1&pageSize=2',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(2);
  });

  it('filtra por status', async () => {
    const seed = [makeNotification({ status: 'sent' }), makeNotification({ status: 'failed' })];
    const repository = makeNotificationRepository(seed);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'GET',
      url: '/notifications/outbox?status=failed',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(1);
    expect(body.items[0].status).toBe('failed');
  });
});

describe('POST /notifications/outbox/:id/retry', () => {
  it('reprocessa notificação falhada', async () => {
    const existing = makeNotification({ status: 'failed' });
    const repository = makeNotificationRepository([existing]);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'POST',
      url: `/notifications/outbox/${existing.id}/retry`,
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe('pending');
    expect(body.lastError).toBeNull();
  });

  it('retorna 404 quando não encontrada', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: `/notifications/outbox/${crypto.randomUUID()}/retry`,
    });
    expect(response.statusCode).toBe(404);
  });

  it('rejeita retry de notificação que não falhou', async () => {
    const existing = makeNotification({ status: 'pending' });
    const repository = makeNotificationRepository([existing]);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'POST',
      url: `/notifications/outbox/${existing.id}/retry`,
    });
    expect(response.statusCode).toBe(400);
  });
});
