import type { Database } from '@konze/database';
import { count, eq } from 'drizzle-orm';

import type { UserRole } from '@konze/contracts';
import { schema } from '@konze/database';

/** Usuário retornado pelo repositório, incluindo o hash de senha (nunca exposto à interface). */
export interface AuthUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly passwordHash: string;
}

export interface InsertAuditLogParams {
  readonly actorUserId: string | null;
  readonly action: string;
  readonly entityType: string;
  readonly entityId?: string | null;
  readonly metadata?: Record<string, unknown>;
}

export interface AuthRepository {
  readonly findUserByEmail: (email: string) => Promise<AuthUser | null>;
  readonly findUserById: (id: string) => Promise<AuthUser | null>;
  readonly countUsers: () => Promise<number>;
  readonly createUser: (input: {
    readonly name: string;
    readonly email: string;
    readonly passwordHash: string;
    readonly role: UserRole;
    readonly isActive?: boolean;
  }) => Promise<AuthUser>;
  readonly insertAuditLog: (params: InsertAuditLogParams) => Promise<void>;
}

/** Repositório de autenticação sobre PostgreSQL via Drizzle. */
export function createAuthRepository(db: Database): AuthRepository {
  const mapUser = (row: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: Date;
    passwordHash: string;
  }): AuthUser => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    passwordHash: row.passwordHash,
  });

  return {
    async findUserByEmail(email: string): Promise<AuthUser | null> {
      const [row] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);
      return row ? mapUser(row) : null;
    },

    async findUserById(id: string): Promise<AuthUser | null> {
      const [row] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
      return row ? mapUser(row) : null;
    },

    async countUsers(): Promise<number> {
      const rows = await db.select({ count: count() }).from(schema.users);
      return Number(rows[0]?.count ?? 0);
    },

    async createUser(input): Promise<AuthUser> {
      const [row] = await db
        .insert(schema.users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role,
          isActive: input.isActive ?? true,
        })
        .returning();
      if (!row) {
        throw new Error('Não foi possível criar o usuário.');
      }
      return mapUser(row);
    },

    async insertAuditLog(params: InsertAuditLogParams): Promise<void> {
      await db.insert(schema.auditLogs).values({
        actorUserId: params.actorUserId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata ?? {},
      });
    },
  };
}
