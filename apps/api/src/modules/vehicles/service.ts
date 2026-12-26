import type { VehicleRepository } from './repository';
import type {
  InsertVehicleInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleStatus,
} from '@konze/contracts';

export interface VehiclesServiceDeps {
  readonly repository: VehicleRepository;
}

export interface VehiclesService {
  readonly register: (input: InsertVehicleInput) => Promise<{ readonly vehicle: Vehicle }>;
  readonly list: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: string | null;
  }) => Promise<{ readonly items: readonly Vehicle[]; readonly total: number }>;
  readonly get: (id: string) => Promise<Vehicle>;
  readonly update: (
    id: string,
    input: UpdateVehicleInput,
  ) => Promise<{ readonly vehicle: Vehicle }>;
  readonly remove: (id: string) => Promise<{ readonly ok: boolean }>;
}

/** Serviço de veículos: cadastro, listagem, consulta, atualização e remoção. */
export function createVehiclesService(deps: VehiclesServiceDeps): VehiclesService {
  async function register(input: InsertVehicleInput): Promise<{ readonly vehicle: Vehicle }> {
    const vehicle = await deps.repository.create(input);
    return { vehicle };
  }

  async function list(params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: string | null;
  }): Promise<{
    readonly items: readonly Vehicle[];
    readonly total: number;
  }> {
    return deps.repository.findAll({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search ?? null,
      status: params.status as VehicleStatus | null,
    });
  }

  async function get(id: string): Promise<Vehicle> {
    const vehicle = await deps.repository.findById(id);
    if (!vehicle) {
      throw new Error('Veículo não encontrado.');
    }
    return vehicle;
  }

  async function update(
    id: string,
    input: UpdateVehicleInput,
  ): Promise<{ readonly vehicle: Vehicle }> {
    const vehicle = await deps.repository.update(id, input);
    return { vehicle };
  }

  async function remove(id: string): Promise<{ readonly ok: boolean }> {
    await deps.repository.delete(id);
    return { ok: true };
  }

  return { register, list, get, update, remove };
}
