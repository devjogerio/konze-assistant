import { z } from 'zod';

import { PROPOSAL_RENTAL_RULES } from '@konze/core';

export const vehicleStatusSchema = z.enum(['active', 'inactive', 'maintenance', 'returned']);
export type VehicleStatus = z.infer<typeof vehicleStatusSchema>;

export const contractStatusSchema = z.enum(['active', 'ended', 'cancelled']);
export type ContractStatus = z.infer<typeof contractStatusSchema>;

/** Entrada de criação de um veículo. */
export const insertVehicleSchema = z.object({
  plate: z.string().trim().min(1).max(20).toUpperCase(),
  brand: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  modelYear: z.coerce.number().int().min(1900).max(2100).optional(),
  initialOdometerKm: z.coerce.number().int().min(0).default(0),
  status: vehicleStatusSchema.default('active'),
});

export type InsertVehicleInput = z.infer<typeof insertVehicleSchema>;

/** Veículo exposto às camadas de interface. */
export const vehicleSchema = insertVehicleSchema.extend({
  id: z.string().uuid(),
  currentOdometerKm: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Vehicle = z.infer<typeof vehicleSchema>;

/** Entrada de atualização de um veículo (todos os campos opcionais). */
export const updateVehicleSchema = z.object({
  plate: z.string().trim().min(1).max(20).toUpperCase().optional(),
  brand: z.string().trim().min(1).max(100).optional(),
  model: z.string().trim().min(1).max(100).optional(),
  modelYear: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  initialOdometerKm: z.coerce.number().int().min(0).optional(),
  status: vehicleStatusSchema.optional(),
});

export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;

/** Entrada de criação de um motorista. O telefone segue o formato E.164. */
export const insertDriverSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phoneE164: z.string().trim().min(1).max(20),
  isActive: z.boolean().default(true),
});

export type InsertDriverInput = z.infer<typeof insertDriverSchema>;

/** Motorista exposto às camadas de interface. */
export const driverSchema = insertDriverSchema.extend({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Driver = z.infer<typeof driverSchema>;

/** Entrada de atualização de um motorista (todos os campos opcionais). */
export const updateDriverSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phoneE164: z.string().trim().min(1).max(20).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateDriverInput = z.infer<typeof updateDriverSchema>;

/** Entrada de criação de um contrato de locação.
 *
 * As regras financeiras e de fidelidade têm como padrão o snapshot da proposta
 * comercial (`PROPOSAL_RENTAL_RULES`) e podem ser sobrescritas campo a campo. */
/** Data no formato ISO (YYYY-MM-DD ou data/hora completa). */
export const isoDateSchema = z.string().datetime({ offset: true }).or(z.string().date());

export const insertContractSchema = z.object({
  vehicleId: z.string().uuid(),
  driverId: z.string().uuid(),
  startedAt: isoDateSchema,
  endedAt: isoDateSchema.optional(),
  weeklyRentCents: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.weeklyRentCents),
  weeklyDueWeekday: z.coerce
    .number()
    .int()
    .min(0)
    .max(6)
    .default(PROPOSAL_RENTAL_RULES.weeklyDueWeekday),
  securityDepositInstallments: z.coerce
    .number()
    .int()
    .min(0)
    .default(PROPOSAL_RENTAL_RULES.securityDepositInstallments),
  securityDepositInstallmentCents: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.securityDepositInstallmentCents),
  mileageAllowanceKm: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.mileageAllowanceKm),
  excessMileageCentsPerKm: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.excessMileageCentsPerKm),
  loyaltyRequiredOnTimeWeeks: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.loyaltyRequiredOnTimeWeeks),
  freeWeekNumber: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.freeWeekNumber),
  chargerReplacementCents: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(PROPOSAL_RENTAL_RULES.chargerReplacementCents),
});

export type InsertContractInput = z.infer<typeof insertContractSchema>;

/** Contrato de locação exposto às camadas de interface. */
export const contractSchema = insertContractSchema.extend({
  id: z.string().uuid(),
  status: contractStatusSchema.default('active'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Contract = z.infer<typeof contractSchema>;

/** Entrada de atualização de um contrato (campos sensíveis, todos opcionais). */
export const updateContractSchema = z.object({
  status: contractStatusSchema.optional(),
  endedAt: z.string().date().optional().nullable(),
});

export type UpdateContractInput = z.infer<typeof updateContractSchema>;
