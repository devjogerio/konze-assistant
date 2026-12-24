import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['admin', 'manager', 'operator', 'finance']);

export const vehicleStatusEnum = pgEnum('vehicle_status', [
  'active',
  'inactive',
  'maintenance',
  'returned',
]);

export const contractStatusEnum = pgEnum('contract_status', ['active', 'ended', 'cancelled']);

export const invoiceStatusEnum = pgEnum('invoice_status', [
  'pending',
  'paid',
  'overdue',
  'waived',
  'cancelled',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending_review',
  'confirmed',
  'rejected',
]);

export const documentSourceEnum = pgEnum('document_source', ['whatsapp', 'web', 'api']);

export const documentKindEnum = pgEnum('document_kind', [
  'panel_photo',
  'pix_receipt',
  'delivery_photo',
  'return_photo',
  'claim_photo',
  'gps_location',
  'charger_photo',
  'other',
]);

export const documentStatusEnum = pgEnum('document_status', [
  'uploaded',
  'processing',
  'processed',
  'needs_review',
  'approved',
  'rejected',
]);

export const messageDirectionEnum = pgEnum('message_direction', ['inbound', 'outbound']);

export const outboxChannelEnum = pgEnum('outbox_channel', ['whatsapp']);

export const notificationStatusEnum = pgEnum('notification_status', [
  'pending',
  'queued',
  'sent',
  'failed',
  'cancelled',
]);

export const mileageReadingStatusEnum = pgEnum('mileage_reading_status', [
  'pending_review',
  'confirmed',
  'rejected',
]);

export const loyaltyWeekStatusEnum = pgEnum('loyalty_week_status', ['on_time', 'late', 'exempt']);

export const claimStatusEnum = pgEnum('claim_status', [
  'open',
  'awaiting_driver_info',
  'sent_to_insurer',
  'closed',
]);

export const chargerEventTypeEnum = pgEnum('charger_event_type', ['delivered', 'returned']);

export const fineStatusEnum = pgEnum('fine_status', [
  'open',
  'notified',
  'paid',
  'appealed',
  'closed',
]);

export const maintenanceAlertStatusEnum = pgEnum('maintenance_alert_status', [
  'scheduled',
  'notified',
  'done',
  'cancelled',
]);
