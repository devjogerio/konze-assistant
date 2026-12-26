import type { DriverRepository } from './repository';
import type { Driver, InsertDriverInput, UpdateDriverInput } from '@konze/contracts';

export interface DriversServiceDeps {
  readonly repository: DriverRepository;
}

export interface DriversService {
  readonly register: (input: InsertDriverInput) => Promise<{ readonly driver: Driver }>;
  readonly list: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly isActive?: boolean | null;
  }) => Promise<{ readonly items: readonly Driver[]; readonly total: number }>;
  readonly get: (id: string) => Promise<Driver>;
  readonly update: (id: string, input: UpdateDriverInput) => Promise<{ readonly driver: Driver }>;
  readonly remove: (id: string) => Promise<{ readonly ok: boolean }>;
}

/** Serviço de motoristas: cadastro, listagem, consulta, atualização e remoção. */
export function createDriversService(deps: DriversServiceDeps): DriversService {
  async function register(input: InsertDriverInput): Promise<{ readonly driver: Driver }> {
    const driver = await deps.repository.create(input);
    return { driver };
  }

  async function list(params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly isActive?: boolean | null;
  }): Promise<{
    readonly items: readonly Driver[];
    readonly total: number;
  }> {
    return deps.repository.findAll({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search ?? null,
      isActive: params.isActive ?? null,
    });
  }

  async function get(id: string): Promise<Driver> {
    const driver = await deps.repository.findById(id);
    if (!driver) {
      throw new Error('Motorista não encontrado.');
    }
    return driver;
  }

  async function update(
    id: string,
    input: UpdateDriverInput,
  ): Promise<{ readonly driver: Driver }> {
    const driver = await deps.repository.update(id, input);
    return { driver };
  }

  async function remove(id: string): Promise<{ readonly ok: boolean }> {
    await deps.repository.delete(id);
    return { ok: true };
  }

  return { register, list, get, update, remove };
}
