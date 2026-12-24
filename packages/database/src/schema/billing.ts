import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { documents } from './documents';
import { invoiceStatusEnum, paymentStatusEnum } from './enums';
import { rentalContracts } from './fleet';
import { users } from './identity';

export const weeklyInvoices = pgTable(
  'weekly_invoices',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    weekNumber: integer('week_number').notNull(),
    dueDate: date('due_date').notNull(),
    amountCents: integer('amount_cents').notNull(),
    isFreeWeek: boolean('is_free_week').notNull().default(false),
    status: invoiceStatusEnum('status').notNull().default('pending'),
    paidAmountCents: integer('paid_amount_cents'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('weekly_invoices_contract_week_unique').on(table.contractId, table.weekNumber),
    index('weekly_invoices_status_due_idx').on(table.status, table.dueDate),
  ],
);

export const securityDepositInstallments = pgTable(
  'security_deposit_installments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    installmentNumber: smallint('installment_number').notNull(),
    dueDate: date('due_date').notNull(),
    amountCents: integer('amount_cents').notNull(),
    status: invoiceStatusEnum('status').notNull().default('pending'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('security_deposit_contract_number_unique').on(
      table.contractId,
      table.installmentNumber,
    ),
    index('security_deposit_status_due_idx').on(table.status, table.dueDate),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    weeklyInvoiceId: uuid('weekly_invoice_id').references(() => weeklyInvoices.id, {
      onDelete: 'set null',
    }),
    depositInstallmentId: uuid('deposit_installment_id').references(
      () => securityDepositInstallments.id,
      { onDelete: 'set null' },
    ),
    amountCents: integer('amount_cents').notNull(),
    method: text('method').notNull().default('pix'),
    status: paymentStatusEnum('status').notNull().default('pending_review'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    receiptDocumentId: uuid('receipt_document_id').references(() => documents.id, {
      onDelete: 'set null',
    }),
    confirmedByUserId: uuid('confirmed_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('payments_contract_idx').on(table.contractId),
    index('payments_invoice_idx').on(table.weeklyInvoiceId),
    index('payments_status_idx').on(table.status),
  ],
);
