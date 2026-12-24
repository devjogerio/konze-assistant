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

import { weeklyInvoices } from './billing';
import { documents } from './documents';
import {
  chargerEventTypeEnum,
  claimStatusEnum,
  fineStatusEnum,
  loyaltyWeekStatusEnum,
  maintenanceAlertStatusEnum,
  mileageReadingStatusEnum,
} from './enums';
import { drivers, rentalContracts, vehicles } from './fleet';
import { users } from './identity';

export const mileageReadings = pgTable(
  'mileage_readings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    weeklyInvoiceId: uuid('weekly_invoice_id').references(() => weeklyInvoices.id, {
      onDelete: 'set null',
    }),
    odometerKm: integer('odometer_km').notNull(),
    batteryPercent: smallint('battery_percent'),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull(),
    photoDocumentId: uuid('photo_document_id').references(() => documents.id, {
      onDelete: 'set null',
    }),
    ocrConfidencePercent: smallint('ocr_confidence_percent'),
    status: mileageReadingStatusEnum('status').notNull().default('pending_review'),
    excessKm: integer('excess_km'),
    excessAmountCents: integer('excess_amount_cents'),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('mileage_readings_photo_unique').on(table.photoDocumentId),
    index('mileage_readings_contract_captured_idx').on(table.contractId, table.capturedAt),
    index('mileage_readings_status_idx').on(table.status),
  ],
);

export const loyaltyWeeks = pgTable(
  'loyalty_weeks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'cascade' }),
    weekNumber: integer('week_number').notNull(),
    weekStartDate: date('week_start_date').notNull(),
    status: loyaltyWeekStatusEnum('status').notNull().default('on_time'),
    weeklyInvoiceId: uuid('weekly_invoice_id').references(() => weeklyInvoices.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('loyalty_weeks_contract_week_unique').on(table.contractId, table.weekNumber),
  ],
);

export const claims = pgTable(
  'claims',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    openedAt: timestamp('opened_at', { withTimezone: true }).notNull().defaultNow(),
    status: claimStatusEnum('status').notNull().default('open'),
    requiresGps: boolean('requires_gps').notNull().default(true),
    requiresPhotos: boolean('requires_photos').notNull().default(true),
    managerNotifiedAt: timestamp('manager_notified_at', { withTimezone: true }),
    protocolNumber: text('protocol_number'),
    notes: text('notes'),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('claims_contract_idx').on(table.contractId),
    index('claims_status_idx').on(table.status),
  ],
);

export const chargerEvents = pgTable(
  'charger_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractId: uuid('contract_id')
      .notNull()
      .references(() => rentalContracts.id, { onDelete: 'restrict' }),
    type: chargerEventTypeEnum('type').notNull(),
    photoDocumentId: uuid('photo_document_id').references(() => documents.id, {
      onDelete: 'set null',
    }),
    checklistOk: boolean('checklist_ok').notNull().default(false),
    notes: text('notes'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull().defaultNow(),
    recordedByUserId: uuid('recorded_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('charger_events_contract_idx').on(table.contractId, table.occurredAt)],
);

export const fines = pgTable(
  'fines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    contractId: uuid('contract_id').references(() => rentalContracts.id, {
      onDelete: 'set null',
    }),
    driverId: uuid('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    externalId: text('external_id'),
    description: text('description').notNull(),
    amountCents: integer('amount_cents').notNull(),
    dueDate: date('due_date'),
    status: fineStatusEnum('status').notNull().default('open'),
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('fines_external_id_unique').on(table.externalId),
    index('fines_vehicle_status_idx').on(table.vehicleId, table.status),
  ],
);

export const maintenanceAlerts = pgTable(
  'maintenance_alerts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    triggerOdometerKm: integer('trigger_odometer_km').notNull(),
    status: maintenanceAlertStatusEnum('status').notNull().default('scheduled'),
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('maintenance_alerts_vehicle_status_idx').on(table.vehicleId, table.status)],
);
