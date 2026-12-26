import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../app';
import { registerContractsRoutes } from './routes';
import { createContractsService } from './service';
import type { ContractsServiceDeps } from './service';
import type { ContractRepository } from './repository';
import type { VehicleRepository } from '../vehicles/repository';
import type { DriverRepository } from '../drivers/repository';
import type { Contract } from '@konze/contracts';
import { contractSchema } from '@konze/contracts';

const openApps: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

function makeContract(overrides: Partial<Contract> = {}): Contract {
  return {
    id: crypto.randomUUID(),
    vehicleId: crypto.randomUUID(),
    driverId: crypto.randomUUID(),
    status: 'active',
    startedAt: new Date().toISOString(),
    endedAt: undefined,
    weeklyRentCents: 115_000,
    weeklyDueWeekday: 6,
    securityDepositInstallments: 9,
    securityDepositInstallmentCents: 15_000,
    mileageAllowanceKm: 1_800,
    excessMileageCentsPerKm: 88,
    loyaltyRequiredOnTimeWeeks: 25,
    freeWeekNumber: 26,
    chargerReplacementCents: 150_000,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeContractRepository(seed?: Contract[]): ContractRepository {
  const contracts = new Map<string, Contract>((seed ?? []).map((c) => [c.id, c]));
  return {
    async findById(id: string): Promise<Contract | null> {
      return contracts.get(id) ?? null;
    },
    async findActiveByVehicleId(vehicleId: string): Promise<Contract | null> {
      return (
        Array.from(contracts.values()).find(
          (c) => c.vehicleId === vehicleId && c.status === 'active',
        ) ?? null
      );
    },
    async findActiveByDriverId(driverId: string): Promise<Contract | null> {
      return (
        Array.from(contracts.values()).find(
          (c) => c.driverId === driverId && c.status === 'active',
        ) ?? null
      );
    },
    async findAll(
      params,
    ): Promise<{ readonly items: readonly Contract[]; readonly total: number }> {
      let items = Array.from(contracts.values());
      if (params.status) {
        items = items.filter((c) => c.status === params.status);
      }
      if (params.vehicleId) {
        items = items.filter((c) => c.vehicleId === params.vehicleId);
      }
      if (params.driverId) {
        items = items.filter((c) => c.driverId === params.driverId);
      }
      const total = items.length;
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      items = items.slice((page - 1) * pageSize, page * pageSize);
      return { items, total };
    },
    async create(input): Promise<Contract> {
      const contract: Contract = {
        ...makeContract(),
        id: crypto.randomUUID(),
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        startedAt: input.startedAt,
        endedAt: input.endedAt ?? undefined,
        weeklyRentCents: input.weeklyRentCents,
        weeklyDueWeekday: input.weeklyDueWeekday,
        securityDepositInstallments: input.securityDepositInstallments,
        securityDepositInstallmentCents: input.securityDepositInstallmentCents,
        mileageAllowanceKm: input.mileageAllowanceKm,
        excessMileageCentsPerKm: input.excessMileageCentsPerKm,
        loyaltyRequiredOnTimeWeeks: input.loyaltyRequiredOnTimeWeeks,
        freeWeekNumber: input.freeWeekNumber,
        chargerReplacementCents: input.chargerReplacementCents,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      contracts.set(contract.id, contract);
      return contract;
    },
    async update(id: string, input): Promise<Contract> {
      const existing = await this.findById(id);
      if (!existing) {
        throw new Error('Contrato não encontrado.');
      }
      const updated: Contract = {
        ...existing,
        ...input,
        endedAt: input.endedAt ?? undefined,
        updatedAt: new Date().toISOString(),
      };
      if (input.endedAt !== undefined) {
        updated.endedAt = input.endedAt ?? undefined;
      }
      contracts.set(id, updated);
      return updated;
    },
    async cancel(id: string): Promise<Contract> {
      return this.update(id, { status: 'cancelled' });
    },
  };
}

function makeVehicleRepository(existingIds: string[] = []): VehicleRepository {
  return {
    async findById(id: string): Promise<{ id: string } | null> {
      return existingIds.includes(id) ? { id } : null;
    },
    async findByPlate(): Promise<null> {
      return null;
    },
    async findAll(): Promise<{ readonly items: readonly never[]; readonly total: number }> {
      return { items: [], total: 0 };
    },
    async create(): Promise<never> {
      throw new Error('not implemented in test');
    },
    async update(): Promise<never> {
      throw new Error('not implemented in test');
    },
    async delete(): Promise<void> {
      return;
    },
  } as unknown as VehicleRepository;
}

function makeDriverRepository(existingIds: string[] = []): DriverRepository {
  return {
    async findById(id: string): Promise<{ id: string } | null> {
      return existingIds.includes(id) ? { id } : null;
    },
    async findByPhone(): Promise<null> {
      return null;
    },
    async findAll(): Promise<{ readonly items: readonly never[]; readonly total: number }> {
      return { items: [], total: 0 };
    },
    async create(): Promise<never> {
      throw new Error('not implemented in test');
    },
    async update(): Promise<never> {
      throw new Error('not implemented in test');
    },
    async delete(): Promise<void> {
      return;
    },
  } as unknown as DriverRepository;
}

function appWith(
  deps: Partial<ContractsServiceDeps> & {
    readonly vehicleId?: string;
    readonly driverId?: string;
  } = {},
): {
  app: FastifyInstance;
  vehicleId: string;
  driverId: string;
} {
  const app = buildApp();
  openApps.push(app);
  const vehicleId = deps.vehicleId ?? crypto.randomUUID();
  const driverId = deps.driverId ?? crypto.randomUUID();
  registerContractsRoutes(
    app,
    createContractsService({
      repository: deps.repository ?? makeContractRepository(),
      vehicleRepository: deps.vehicleRepository ?? makeVehicleRepository([vehicleId]),
      driverRepository: deps.driverRepository ?? makeDriverRepository([driverId]),
    }),
  );
  return { app, vehicleId, driverId };
}

describe('POST /contracts', () => {
  it('cria um contrato com snapshot das regras da proposta', async () => {
    const { app, vehicleId, driverId } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: {
        vehicleId,
        driverId,
        startedAt: '2026-12-26',
      },
    });
    expect(response.statusCode).toBe(201);
    const body = contractSchema.parse(response.json());
    expect(body.vehicleId).toBe(vehicleId);
    expect(body.driverId).toBe(driverId);
    expect(body.status).toBe('active');
    // Snapshot da proposta comercial
    expect(body.weeklyRentCents).toBe(115_000);
    expect(body.weeklyDueWeekday).toBe(6);
    expect(body.securityDepositInstallments).toBe(9);
    expect(body.securityDepositInstallmentCents).toBe(15_000);
    expect(body.mileageAllowanceKm).toBe(1_800);
    expect(body.excessMileageCentsPerKm).toBe(88);
    expect(body.loyaltyRequiredOnTimeWeeks).toBe(25);
    expect(body.freeWeekNumber).toBe(26);
    expect(body.chargerReplacementCents).toBe(150_000);
  });

  it('rejeita veículo inexistente', async () => {
    const { app, driverId } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: {
        vehicleId: crypto.randomUUID(),
        driverId,
        startedAt: '2026-12-26',
      },
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'CONTRACT_NOT_FOUND' });
  });

  it('rejeita motorista inexistente', async () => {
    const { app, vehicleId } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: {
        vehicleId,
        driverId: crypto.randomUUID(),
        startedAt: '2026-12-26',
      },
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'CONTRACT_NOT_FOUND' });
  });

  it('rejeita veículo já em contrato ativo', async () => {
    const active = makeContract({ status: 'active' });
    const repository = makeContractRepository([active]);
    const { app, driverId } = appWith({ repository, vehicleId: active.vehicleId });
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: {
        vehicleId: active.vehicleId,
        driverId,
        startedAt: '2026-12-26',
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'CONTRACT_ALREADY_ACTIVE' });
  });

  it('rejeita motorista já em contrato ativo', async () => {
    const active = makeContract({ status: 'active' });
    const repository = makeContractRepository([active]);
    const { app, vehicleId } = appWith({ repository, driverId: active.driverId });
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: {
        vehicleId,
        driverId: active.driverId,
        startedAt: '2026-12-26',
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'CONTRACT_ALREADY_ACTIVE' });
  });

  it('rejeita dados inválidos', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/contracts',
      payload: { vehicleId: 'não-é-uuid', driverId: '', startedAt: '' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('GET /contracts', () => {
  it('lista contratos com paginação', async () => {
    const seed = Array.from({ length: 5 }, () => makeContract());
    const repository = makeContractRepository(seed);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'GET',
      url: '/contracts?page=1&pageSize=2',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(2);
  });

  it('filtra por status', async () => {
    const seed = [makeContract({ status: 'active' }), makeContract({ status: 'ended' })];
    const repository = makeContractRepository(seed);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'GET',
      url: '/contracts?status=ended',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(1);
    expect(body.items[0].status).toBe('ended');
  });
});

describe('GET /contracts/:id', () => {
  it('devolve o contrato existente', async () => {
    const existing = makeContract();
    const repository = makeContractRepository([existing]);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'GET',
      url: `/contracts/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    const body = contractSchema.parse(response.json());
    expect(body.id).toBe(existing.id);
  });

  it('retorna 404 quando não encontrado', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'GET',
      url: `/contracts/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'CONTRACT_NOT_FOUND' });
  });
});

describe('PUT /contracts/:id', () => {
  it('atualiza o contrato', async () => {
    const existing = makeContract({ status: 'active' });
    const repository = makeContractRepository([existing]);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'PUT',
      url: `/contracts/${existing.id}`,
      payload: { status: 'ended', endedAt: '2026-12-31' },
    });
    expect(response.statusCode).toBe(200);
    const body = contractSchema.parse(response.json());
    expect(body.status).toBe('ended');
    expect(body.endedAt).toBe('2026-12-31');
  });

  it('retorna 404 quando não encontrado', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'PUT',
      url: `/contracts/${crypto.randomUUID()}`,
      payload: { status: 'ended' },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe('DELETE /contracts/:id', () => {
  it('cancela o contrato', async () => {
    const existing = makeContract({ status: 'active' });
    const repository = makeContractRepository([existing]);
    const { app } = appWith({ repository });
    const response = await app.inject({
      method: 'DELETE',
      url: `/contracts/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    const body = contractSchema.parse(response.json());
    expect(body.status).toBe('cancelled');
  });

  it('retorna 404 quando não encontrado', async () => {
    const { app } = appWith();
    const response = await app.inject({
      method: 'DELETE',
      url: `/contracts/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
  });
});
