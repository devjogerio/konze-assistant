import type { Database } from '@konze/database';
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';

import type {
  InsertOutboxNotificationInput,
  NotificationStatus,
  OutboxNotification,
} from '@konze/contracts';
import { schema } from '@konze/database';

export interface NotificationRepository {
  readonly findById: (id: string) => Promise<OutboxNotification | null>;
  readonly findByIdempotencyKey: (key: string) => Promise<OutboxNotification | null>;
  readonly findAll: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly status?: NotificationStatus | null;
  }) => Promise<{ readonly items: readonly OutboxNotification[]; readonly total: number }>;
  readonly findPending: (params: {
    readonly limit: number;
  }) => Promise<readonly OutboxNotification[]>;
  readonly create: (input: InsertOutboxNotificationInput) => Promise<OutboxNotification>;
  readonly updateStatus: (
    id: string,
    input: {
      readonly status: NotificationStatus;
      readonly sentAt?: string | null;
      readonly lastError?: string | null;
    },
  ) => Promise<OutboxNotification>;
  readonly incrementAttempts: (id: string) => Promise<void>;
}

function mapOutboxNotification(row: {
  id: string;
  channel: string;
  recipientPhoneE164: string;
  templateKey: string;
  payload: Record<string, unknown>;
  scheduledFor: Date;
  status: NotificationStatus;
  attempts: number;
  lastError: string | null;
  sentAt: Date | null;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
}): OutboxNotification {
  return {
    id: row.id,
    channel: row.channel as 'whatsapp',
    recipientPhoneE164: row.recipientPhoneE164,
    templateKey: row.templateKey,
    payload: row.payload,
    scheduledFor: row.scheduledFor.toISOString(),
    status: row.status,
    attempts: row.attempts,
    lastError: row.lastError,
    sentAt: row.sentAt?.toISOString() ?? null,
    idempotencyKey: row.idempotencyKey,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Repositório de notificações da outbox sobre PostgreSQL via Drizzle. */
export function createNotificationsRepository(db: Database): NotificationRepository {
  return {
    async findById(id: string): Promise<OutboxNotification | null> {
      const [row] = await db
        .select()
        .from(schema.notificationOutbox)
        .where(eq(schema.notificationOutbox.id, id))
        .limit(1);
      return row ? mapOutboxNotification(row) : null;
    },

    async findByIdempotencyKey(key: string): Promise<OutboxNotification | null> {
      const [row] = await db
        .select()
        .from(schema.notificationOutbox)
        .where(eq(schema.notificationOutbox.idempotencyKey, key))
        .limit(1);
      return row ? mapOutboxNotification(row) : null;
    },

    async findAll(params): Promise<{
      readonly items: readonly OutboxNotification[];
      readonly total: number;
    }> {
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      const offset = (page - 1) * pageSize;

      const conditions = [];
      if (params.status) {
        conditions.push(eq(schema.notificationOutbox.status, params.status));
      }

      const [totalRow] = await db
        .select({ total: count() })
        .from(schema.notificationOutbox)
        .where(conditions.length ? and(...conditions) : undefined);

      const rows = await db
        .select()
        .from(schema.notificationOutbox)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(schema.notificationOutbox.createdAt))
        .limit(pageSize)
        .offset(offset);

      return {
        items: rows.map(mapOutboxNotification),
        total: Number(totalRow?.total ?? 0),
      };
    },

    async findPending(params): Promise<readonly OutboxNotification[]> {
      const limit = Math.min(100, Math.max(1, params.limit));
      const rows = await db
        .select()
        .from(schema.notificationOutbox)
        .where(eq(schema.notificationOutbox.status, 'pending'))
        .orderBy(asc(schema.notificationOutbox.scheduledFor))
        .limit(limit)
        .for('update', { skipLocked: true });
      return rows.map(mapOutboxNotification);
    },

    async create(input): Promise<OutboxNotification> {
      const [row] = await db
        .insert(schema.notificationOutbox)
        .values({
          recipientPhoneE164: input.recipientPhoneE164,
          templateKey: input.templateKey,
          payload: input.payload,
          scheduledFor: new Date(input.scheduledFor),
          status: 'pending',
          idempotencyKey: input.idempotencyKey,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar a notificação.');
      }
      return mapOutboxNotification(row);
    },

    async updateStatus(id, input): Promise<OutboxNotification> {
      const [row] = await db
        .update(schema.notificationOutbox)
        .set({
          status: input.status,
          ...(input.sentAt !== undefined
            ? { sentAt: input.sentAt ? new Date(input.sentAt) : null }
            : {}),
          ...(input.lastError !== undefined ? { lastError: input.lastError ?? null } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.notificationOutbox.id, id))
        .returning();
      if (!row) {
        throw new Error('Notificação não encontrada.');
      }
      return mapOutboxNotification(row);
    },

    async incrementAttempts(id): Promise<void> {
      await db
        .update(schema.notificationOutbox)
        .set({
          attempts: sql`${schema.notificationOutbox.attempts} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(schema.notificationOutbox.id, id));
    },
  };
}
