import type { ContractRepository } from './repository';
import type { VehicleRepository } from '../vehicles/repository';
import type { DriverRepository } from '../drivers/repository';
import type { Contract, ContractStatus, InsertContractInput } from '@konze/contracts';

export interface ContractsServiceDeps {
  readonly repository: ContractRepository;
  readonly vehicleRepository: VehicleRepository;
  readonly driverRepository: DriverRepository;
}

export interface ContractsService {
  readonly create: (input: InsertContractInput) => Promise<{ readonly contract: Contract }>;
  readonly list: (params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: string | null;
    readonly vehicleId?: string | null;
    readonly driverId?: string | null;
  }) => Promise<{ readonly items: readonly Contract[]; readonly total: number }>;
  readonly get: (id: string) => Promise<Contract>;
  readonly update: (
    id: string,
    input: { readonly status?: 'active' | 'ended' | 'cancelled'; readonly endedAt?: string | null },
  ) => Promise<{ readonly contract: Contract }>;
  readonly cancel: (id: string) => Promise<{ readonly contract: Contract }>;
}

/** Serviço de contratos: cria um contrato com snapshot das regras da proposta,
 *  garantindo que veículo e motorista não estejam em outro contrato ativo. */
export function createContractsService(deps: ContractsServiceDeps): ContractsService {
  async function create(input: InsertContractInput): Promise<{ readonly contract: Contract }> {
    const vehicle = await deps.vehicleRepository.findById(input.vehicleId);
    if (!vehicle) {
      throw new Error('Veículo não encontrado.');
    }
    const driver = await deps.driverRepository.findById(input.driverId);
    if (!driver) {
      throw new Error('Motorista não encontrado.');
    }

    const activeByVehicle = await deps.repository.findActiveByVehicleId(input.vehicleId);
    if (activeByVehicle) {
      throw new Error('Este veículo já possui um contrato ativo.');
    }

    const activeByDriver = await deps.repository.findActiveByDriverId(input.driverId);
    if (activeByDriver) {
      throw new Error('Este motorista já possui um contrato ativo.');
    }

    const startedAt = new Date(input.startedAt);
    const endedAt = input.endedAt ? new Date(input.endedAt) : undefined;
    if (endedAt && endedAt <= startedAt) {
      throw new Error('A data de encerramento deve ser posterior à de início.');
    }

    const contract = await deps.repository.create(input);
    return { contract };
  }

  async function list(params: {
    readonly page: number;
    readonly pageSize: number;
    readonly search?: string | null;
    readonly status?: string | null;
    readonly vehicleId?: string | null;
    readonly driverId?: string | null;
  }): Promise<{
    readonly items: readonly Contract[];
    readonly total: number;
  }> {
    return deps.repository.findAll({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search ?? null,
      status: params.status as ContractStatus | null,
      vehicleId: params.vehicleId ?? null,
      driverId: params.driverId ?? null,
    });
  }

  async function get(id: string): Promise<Contract> {
    const contract = await deps.repository.findById(id);
    if (!contract) {
      throw new Error('Contrato não encontrado.');
    }
    return contract;
  }

  async function update(
    id: string,
    input: {
      readonly status?: 'active' | 'ended' | 'cancelled';
      readonly endedAt?: string | null;
    },
  ): Promise<{ readonly contract: Contract }> {
    const contract = await deps.repository.update(id, {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.endedAt !== undefined ? { endedAt: input.endedAt } : {}),
    });
    return { contract };
  }

  async function cancel(id: string): Promise<{ readonly contract: Contract }> {
    const contract = await deps.repository.cancel(id);
    return { contract };
  }

  return { create, list, get, update, cancel };
}
