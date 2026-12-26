import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { documentKindEnum, documentSourceEnum, documentStatusEnum } from './enums';
import { messages } from './messaging';

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: documentKindEnum('kind').notNull(),
    status: documentStatusEnum('status').notNull().default('uploaded'),
    source: documentSourceEnum('source').notNull().default('whatsapp'),
    storageKey: text('storage_key').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes'),
    sha256: text('sha256'),
    sourceMessageId: uuid('source_message_id').references(() => messages.id, {
      onDelete: 'set null',
    }),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('documents_storage_key_unique').on(table.storageKey),
    index('documents_source_message_idx').on(table.sourceMessageId),
    index('documents_kind_status_idx').on(table.kind, table.status),
  ],
);
