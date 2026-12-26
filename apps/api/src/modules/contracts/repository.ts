import type { Database } from '@konze/database';
import { and, count, desc, eq } from 'drizzle-orm';

import type {
  Contract,
  ContractStatus,
  InsertContractInput,
  UpdateContractInput,
} from '@konze/contracts';
import { schema } from '@konze/database';

export interface ContractRepository {
  readonly findById: (id: string) => Promise<Contract | null>;
  readonly findActiveByVehicleId: (vehicleId: string) => Promise<Contract | null>;
  readonly findActiveByDriverId: (driverId: string) => Promise<Contract | null>;
  readonly findAll: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: ContractStatus | null;
    readonly vehicleId?: string | null;
    readonly driverId?: string | null;
  }) => Promise<{ readonly items: readonly Contract[]; readonly total: number }>;
  readonly create: (input: InsertContractInput) => Promise<Contract>;
  readonly update: (id: string, input: UpdateContractInput) => Promise<Contract>;
  readonly cancel: (id: string) => Promise<Contract>;
}

function mapContract(row: {
  id: string;
  vehicleId: string;
  driverId: string;
  status: ContractStatus;
  startedAt: string;
  endedAt: string | null;
  weeklyRentCents: number;
  weeklyDueWeekday: number;
  securityDepositInstallments: number;
  securityDepositInstallmentCents: number;
  mileageAllowanceKm: number;
  excessMileageCentsPerKm: number;
  loyaltyRequiredOnTimeWeeks: number;
  freeWeekNumber: number;
  chargerReplacementCents: number;
  createdAt: Date;
  updatedAt: Date;
}): Contract {
  return {
    id: row.id,
    vehicleId: row.vehicleId,
    driverId: row.driverId,
    status: row.status,
    startedAt: row.startedAt,
    endedAt: row.endedAt ?? undefined,
    weeklyRentCents: row.weeklyRentCents,
    weeklyDueWeekday: row.weeklyDueWeekday,
    securityDepositInstallments: row.securityDepositInstallments,
    securityDepositInstallmentCents: row.securityDepositInstallmentCents,
    mileageAllowanceKm: row.mileageAllowanceKm,
    excessMileageCentsPerKm: row.excessMileageCentsPerKm,
    loyaltyRequiredOnTimeWeeks: row.loyaltyRequiredOnTimeWeeks,
    freeWeekNumber: row.freeWeekNumber,
    chargerReplacementCents: row.chargerReplacementCents,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Repositório de contratos de locação sobre PostgreSQL via Drizzle. */
export function createContractsRepository(db: Database): ContractRepository {
  return {
    async findById(id: string): Promise<Contract | null> {
      const [row] = await db
        .select()
        .from(schema.rentalContracts)
        .where(eq(schema.rentalContracts.id, id))
        .limit(1);
      return row ? mapContract(row) : null;
    },

    async findActiveByVehicleId(vehicleId: string): Promise<Contract | null> {
      const [row] = await db
        .select()
        .from(schema.rentalContracts)
        .where(
          and(
            eq(schema.rentalContracts.vehicleId, vehicleId),
            eq(schema.rentalContracts.status, 'active'),
          ),
        )
        .limit(1);
      return row ? mapContract(row) : null;
    },

    async findActiveByDriverId(driverId: string): Promise<Contract | null> {
      const [row] = await db
        .select()
        .from(schema.rentalContracts)
        .where(
          and(
            eq(schema.rentalContracts.driverId, driverId),
            eq(schema.rentalContracts.status, 'active'),
          ),
        )
        .limit(1);
      return row ? mapContract(row) : null;
    },

    async findAll(
      params,
    ): Promise<{ readonly items: readonly Contract[]; readonly total: number }> {
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      const offset = (page - 1) * pageSize;

      const conditions = [];
      if (params.status) {
        conditions.push(eq(schema.rentalContracts.status, params.status));
      }
      if (params.vehicleId) {
        conditions.push(eq(schema.rentalContracts.vehicleId, params.vehicleId));
      }
      if (params.driverId) {
        conditions.push(eq(schema.rentalContracts.driverId, params.driverId));
      }

      const [totalRow] = await db
        .select({ total: count() })
        .from(schema.rentalContracts)
        .where(conditions.length ? and(...conditions) : undefined);

      const rows = await db
        .select()
        .from(schema.rentalContracts)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(schema.rentalContracts.createdAt))
        .limit(pageSize)
        .offset(offset);

      return {
        items: rows.map(mapContract),
        total: Number(totalRow?.total ?? 0),
      };
    },

    async create(input): Promise<Contract> {
      const [row] = await db
        .insert(schema.rentalContracts)
        .values({
          vehicleId: input.vehicleId,
          driverId: input.driverId,
          status: 'active',
          startedAt: input.startedAt,
          endedAt: input.endedAt ?? null,
          weeklyRentCents: input.weeklyRentCents,
          weeklyDueWeekday: input.weeklyDueWeekday,
          securityDepositInstallments: input.securityDepositInstallments,
          securityDepositInstallmentCents: input.securityDepositInstallmentCents,
          mileageAllowanceKm: input.mileageAllowanceKm,
          excessMileageCentsPerKm: input.excessMileageCentsPerKm,
          loyaltyRequiredOnTimeWeeks: input.loyaltyRequiredOnTimeWeeks,
          freeWeekNumber: input.freeWeekNumber,
          chargerReplacementCents: input.chargerReplacementCents,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar o contrato.');
      }
      return mapContract(row);
    },

    async update(id: string, input): Promise<Contract> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Contrato não encontrado.');
      }
      const [row] = await db
        .update(schema.rentalContracts)
        .set({
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.endedAt !== undefined ? { endedAt: input.endedAt ?? null } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.rentalContracts.id, id))
        .returning();
      if (!row) {
        throw new Error('Contrato não encontrado.');
      }
      return mapContract(row);
    },

    async cancel(id: string): Promise<Contract> {
      return this.update(id, { status: 'cancelled' });
    },
  };
}
