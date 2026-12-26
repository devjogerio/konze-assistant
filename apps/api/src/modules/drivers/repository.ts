import type { Database } from '@konze/database';
import { and, count, desc, eq, ilike } from 'drizzle-orm';

import type { InsertDriverInput, UpdateDriverInput, Driver } from '@konze/contracts';
import { schema } from '@konze/database';

export interface DriverRepository {
  readonly findById: (id: string) => Promise<Driver | null>;
  readonly findByPhone: (phoneE164: string) => Promise<Driver | null>;
  readonly findAll: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly isActive?: boolean | null;
  }) => Promise<{ readonly items: readonly Driver[]; readonly total: number }>;
  readonly create: (input: InsertDriverInput) => Promise<Driver>;
  readonly update: (id: string, input: UpdateDriverInput) => Promise<Driver>;
  readonly delete: (id: string) => Promise<void>;
}

function mapDriver(row: {
  id: string;
  name: string;
  phoneE164: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Driver {
  return {
    id: row.id,
    name: row.name,
    phoneE164: row.phoneE164,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Repositório de motoristas sobre PostgreSQL via Drizzle. */
export function createDriversRepository(db: Database): DriverRepository {
  return {
    async findById(id: string): Promise<Driver | null> {
      const [row] = await db
        .select()
        .from(schema.drivers)
        .where(eq(schema.drivers.id, id))
        .limit(1);
      return row ? mapDriver(row) : null;
    },

    async findByPhone(phoneE164: string): Promise<Driver | null> {
      const [row] = await db
        .select()
        .from(schema.drivers)
        .where(eq(schema.drivers.phoneE164, phoneE164))
        .limit(1);
      return row ? mapDriver(row) : null;
    },

    async findAll(params): Promise<{ readonly items: readonly Driver[]; readonly total: number }> {
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      const offset = (page - 1) * pageSize;

      const conditions = [];
      if (params.search) {
        conditions.push(ilike(schema.drivers.name, `%${params.search}%`));
      }
      if (params.isActive !== null && params.isActive !== undefined) {
        conditions.push(eq(schema.drivers.isActive, params.isActive));
      }

      const [totalRow] = await db
        .select({ total: count() })
        .from(schema.drivers)
        .where(conditions.length ? and(...conditions) : undefined);

      const rows = await db
        .select()
        .from(schema.drivers)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(schema.drivers.createdAt))
        .limit(pageSize)
        .offset(offset);

      return {
        items: rows.map(mapDriver),
        total: Number(totalRow?.total ?? 0),
      };
    },

    async create(input): Promise<Driver> {
      const existing = await this.findByPhone(input.phoneE164);
      if (existing) {
        throw new Error(`Já existe um motorista com o telefone ${input.phoneE164}.`);
      }
      const [row] = await db
        .insert(schema.drivers)
        .values({
          name: input.name,
          phoneE164: input.phoneE164,
          isActive: input.isActive ?? true,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar o motorista.');
      }
      return mapDriver(row);
    },

    async update(id: string, input): Promise<Driver> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Motorista não encontrado.');
      }
      if (input.phoneE164 && input.phoneE164 !== existing.phoneE164) {
        const phoneTaken = await this.findByPhone(input.phoneE164);
        if (phoneTaken) {
          throw new Error(`Já existe um motorista com o telefone ${input.phoneE164}.`);
        }
      }
      const [row] = await db
        .update(schema.drivers)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.phoneE164 !== undefined ? { phoneE164: input.phoneE164 } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.drivers.id, id))
        .returning();
      if (!row) {
        throw new Error('Motorista não encontrado.');
      }
      return mapDriver(row);
    },

    async delete(id: string): Promise<void> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Motorista não encontrado.');
      }
      await db.delete(schema.drivers).where(eq(schema.drivers.id, id));
    },
  };
}
