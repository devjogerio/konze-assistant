import type { Database } from '@konze/database';
import { eq } from 'drizzle-orm';

import type {
  Conversation,
  InsertConversationInput,
  InsertMessageInput,
  Message,
} from '@konze/contracts';
import { schema } from '@konze/database';

export interface WhatsAppRepository {
  readonly findConversationByPhone: (phoneE164: string) => Promise<Conversation | null>;
  readonly createConversation: (input: InsertConversationInput) => Promise<Conversation>;
  readonly findMessageByWaMessageId: (waMessageId: string) => Promise<Message | null>;
  readonly createMessage: (input: InsertMessageInput) => Promise<Message>;
  readonly touchConversation: (params: {
    readonly id: string;
    readonly lastMessageAt: Date;
  }) => Promise<void>;
}

function mapConversation(row: {
  id: string;
  phoneE164: string;
  driverId: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): Conversation {
  return {
    id: row.id,
    phoneE164: row.phoneE164,
    driverId: row.driverId,
    lastMessageAt: row.lastMessageAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapMessage(row: {
  id: string;
  conversationId: string;
  waMessageId: string | null;
  direction: string;
  messageType: string;
  body: string | null;
  payload: Record<string, unknown> | null;
  sentAt: Date | null;
  createdAt: Date;
}): Message {
  return {
    id: row.id,
    conversationId: row.conversationId,
    waMessageId: row.waMessageId,
    direction: row.direction as 'inbound' | 'outbound',
    messageType: row.messageType,
    body: row.body,
    payload: row.payload ?? {},
    sentAt: row.sentAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Repositório de conversas e mensagens do WhatsApp sobre PostgreSQL via Drizzle. */
export function createWhatsAppRepository(db: Database): WhatsAppRepository {
  return {
    async findConversationByPhone(phoneE164: string): Promise<Conversation | null> {
      const [row] = await db
        .select()
        .from(schema.conversations)
        .where(eq(schema.conversations.phoneE164, phoneE164))
        .limit(1);
      return row ? mapConversation(row) : null;
    },

    async createConversation(input: InsertConversationInput): Promise<Conversation> {
      const [row] = await db
        .insert(schema.conversations)
        .values({
          phoneE164: input.phoneE164,
          driverId: input.driverId ?? null,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar a conversa.');
      }
      return mapConversation(row);
    },

    async findMessageByWaMessageId(waMessageId: string): Promise<Message | null> {
      const [row] = await db
        .select()
        .from(schema.messages)
        .where(eq(schema.messages.waMessageId, waMessageId))
        .limit(1);
      return row ? mapMessage(row) : null;
    },

    async createMessage(input: InsertMessageInput): Promise<Message> {
      const [row] = await db
        .insert(schema.messages)
        .values({
          conversationId: input.conversationId,
          waMessageId: input.waMessageId ?? null,
          direction: input.direction,
          messageType: input.messageType,
          body: input.body ?? null,
          payload: input.payload ?? {},
          sentAt: input.sentAt ? new Date(input.sentAt) : null,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar a mensagem.');
      }
      return mapMessage(row);
    },

    async touchConversation(params): Promise<void> {
      await db
        .update(schema.conversations)
        .set({
          lastMessageAt: params.lastMessageAt,
          updatedAt: new Date(),
        })
        .where(eq(schema.conversations.id, params.id));
    },
  };
}
