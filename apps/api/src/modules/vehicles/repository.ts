import type { Database } from '@konze/database';
import { and, count, desc, eq, ilike } from 'drizzle-orm';

import type {
  InsertVehicleInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleStatus,
} from '@konze/contracts';
import { schema } from '@konze/database';

export interface VehicleRepository {
  readonly findById: (id: string) => Promise<Vehicle | null>;
  readonly findByPlate: (plate: string) => Promise<Vehicle | null>;
  readonly findAll: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: VehicleStatus | null;
  }) => Promise<{ readonly items: readonly Vehicle[]; readonly total: number }>;
  readonly create: (input: InsertVehicleInput) => Promise<Vehicle>;
  readonly update: (id: string, input: UpdateVehicleInput) => Promise<Vehicle>;
  readonly delete: (id: string) => Promise<void>;
}

function mapVehicle(row: {
  id: string;
  plate: string;
  brand: string;
  model: string;
  modelYear: number | null;
  initialOdometerKm: number;
  currentOdometerKm: number;
  status: VehicleStatus;
  createdAt: Date;
  updatedAt: Date;
}): Vehicle {
  return {
    id: row.id,
    plate: row.plate,
    brand: row.brand,
    model: row.model,
    modelYear: row.modelYear ?? undefined,
    initialOdometerKm: row.initialOdometerKm,
    currentOdometerKm: row.currentOdometerKm,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Repositório de veículos sobre PostgreSQL via Drizzle. */
export function createVehiclesRepository(db: Database): VehicleRepository {
  return {
    async findById(id: string): Promise<Vehicle | null> {
      const [row] = await db
        .select()
        .from(schema.vehicles)
        .where(eq(schema.vehicles.id, id))
        .limit(1);
      return row ? mapVehicle(row) : null;
    },

    async findByPlate(plate: string): Promise<Vehicle | null> {
      const [row] = await db
        .select()
        .from(schema.vehicles)
        .where(eq(schema.vehicles.plate, plate.toUpperCase()))
        .limit(1);
      return row ? mapVehicle(row) : null;
    },

    async findAll(params): Promise<{ readonly items: readonly Vehicle[]; readonly total: number }> {
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      const offset = (page - 1) * pageSize;

      const conditions = [];
      if (params.search) {
        conditions.push(ilike(schema.vehicles.plate, `%${params.search}%`));
      }
      if (params.status) {
        conditions.push(eq(schema.vehicles.status, params.status));
      }

      const [totalRow] = await db
        .select({ total: count() })
        .from(schema.vehicles)
        .where(conditions.length ? and(...conditions) : undefined);

      const rows = await db
        .select()
        .from(schema.vehicles)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(schema.vehicles.createdAt))
        .limit(pageSize)
        .offset(offset);

      return {
        items: rows.map(mapVehicle),
        total: Number(totalRow?.total ?? 0),
      };
    },

    async create(input): Promise<Vehicle> {
      const existing = await this.findByPlate(input.plate);
      if (existing) {
        throw new Error(`Já existe um veículo com a placa ${input.plate}.`);
      }
      const [row] = await db
        .insert(schema.vehicles)
        .values({
          plate: input.plate.toUpperCase(),
          brand: input.brand,
          model: input.model,
          modelYear: input.modelYear ?? null,
          initialOdometerKm: input.initialOdometerKm ?? 0,
          currentOdometerKm: input.initialOdometerKm ?? 0,
          status: input.status ?? 'active',
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar o veículo.');
      }
      return mapVehicle(row);
    },

    async update(id: string, input): Promise<Vehicle> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Veículo não encontrado.');
      }
      if (input.plate && input.plate.toUpperCase() !== existing.plate) {
        const plateTaken = await this.findByPlate(input.plate);
        if (plateTaken) {
          throw new Error(`Já existe um veículo com a placa ${input.plate}.`);
        }
      }
      const [row] = await db
        .update(schema.vehicles)
        .set({
          ...(input.plate !== undefined ? { plate: input.plate.toUpperCase() } : {}),
          ...(input.brand !== undefined ? { brand: input.brand } : {}),
          ...(input.model !== undefined ? { model: input.model } : {}),
          ...(input.modelYear !== undefined ? { modelYear: input.modelYear } : {}),
          ...(input.initialOdometerKm !== undefined
            ? { initialOdometerKm: input.initialOdometerKm }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.vehicles.id, id))
        .returning();
      if (!row) {
        throw new Error('Veículo não encontrado.');
      }
      return mapVehicle(row);
    },

    async delete(id: string): Promise<void> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Veículo não encontrado.');
      }
      await db.delete(schema.vehicles).where(eq(schema.vehicles.id, id));
    },
  };
}
