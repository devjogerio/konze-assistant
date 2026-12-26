import { PROPOSAL_RENTAL_RULES } from '@konze/core';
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

import { contractStatusEnum, vehicleStatusEnum } from './enums';

export const vehicles = pgTable(
  'vehicles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    plate: text('plate').notNull(),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    modelYear: integer('model_year'),
    initialOdometerKm: integer('initial_odometer_km').notNull().default(0),
    currentOdometerKm: integer('current_odometer_km').notNull().default(0),
    status: vehicleStatusEnum('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('vehicles_plate_unique').on(table.plate),
    index('vehicles_status_idx').on(table.status),
  ],
);

export const drivers = pgTable(
  'drivers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    phoneE164: text('phone_e164').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('drivers_phone_unique').on(table.phoneE164)],
);

export const rentalContracts = pgTable(
  'rental_contracts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    vehicleId: uuid('vehicle_id')
      .notNull()
      .references(() => vehicles.id, { onDelete: 'restrict' }),
    driverId: uuid('driver_id')
      .notNull()
      .references(() => drivers.id, { onDelete: 'restrict' }),
    status: contractStatusEnum('status').notNull().default('active'),
    startedAt: date('started_at').notNull(),
    endedAt: date('ended_at'),
    weeklyRentCents: integer('weekly_rent_cents')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.weeklyRentCents),
    weeklyDueWeekday: smallint('weekly_due_weekday')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.weeklyDueWeekday),
    securityDepositInstallments: smallint('security_deposit_installments')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.securityDepositInstallments),
    securityDepositInstallmentCents: integer('security_deposit_installment_cents')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.securityDepositInstallmentCents),
    mileageAllowanceKm: integer('mileage_allowance_km')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.mileageAllowanceKm),
    excessMileageCentsPerKm: integer('excess_mileage_cents_per_km')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.excessMileageCentsPerKm),
    loyaltyRequiredOnTimeWeeks: smallint('loyalty_required_on_time_weeks')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.loyaltyRequiredOnTimeWeeks),
    freeWeekNumber: smallint('free_week_number')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.freeWeekNumber),
    chargerReplacementCents: integer('charger_replacement_cents')
      .notNull()
      .default(PROPOSAL_RENTAL_RULES.chargerReplacementCents),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('rental_contracts_vehicle_idx').on(table.vehicleId),
    index('rental_contracts_driver_idx').on(table.driverId),
    index('rental_contracts_status_idx').on(table.status),
  ],
);
