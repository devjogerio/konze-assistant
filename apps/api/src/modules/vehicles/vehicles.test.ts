import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../app';
import { registerVehiclesRoutes } from './routes';
import { createVehiclesService } from './service';
import type { VehicleRepository } from './repository';
import type { Vehicle } from '@konze/contracts';
import { vehicleSchema } from '@konze/contracts';

const openApps: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

function makeVehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: crypto.randomUUID(),
    plate: 'ABC-1234',
    brand: 'Chevrolet',
    model: 'Onix',
    modelYear: 2022,
    initialOdometerKm: 10000,
    currentOdometerKm: 12000,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeRepository(seed?: Vehicle[]): VehicleRepository {
  const vehicles = new Map<string, Vehicle>((seed ?? []).map((v) => [v.id, v]));
  return {
    async findById(id: string): Promise<Vehicle | null> {
      return vehicles.get(id) ?? null;
    },
    async findByPlate(plate: string): Promise<Vehicle | null> {
      return Array.from(vehicles.values()).find((v) => v.plate === plate.toUpperCase()) ?? null;
    },
    async findAll(params): Promise<{ readonly items: readonly Vehicle[]; readonly total: number }> {
      let items = Array.from(vehicles.values());
      if (params.search) {
        const term = params.search.toUpperCase();
        items = items.filter((v) => v.plate.includes(term));
      }
      if (params.status) {
        items = items.filter((v) => v.status === params.status);
      }
      const total = items.length;
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      items = items.slice((page - 1) * pageSize, page * pageSize);
      return { items, total };
    },
    async create(input): Promise<Vehicle> {
      if (await this.findByPlate(input.plate)) {
        throw new Error(`Já existe um veículo com a placa ${input.plate}.`);
      }
      const vehicle: Vehicle = {
        id: crypto.randomUUID(),
        plate: input.plate.toUpperCase(),
        brand: input.brand,
        model: input.model,
        modelYear: input.modelYear ?? undefined,
        initialOdometerKm: input.initialOdometerKm ?? 0,
        currentOdometerKm: input.initialOdometerKm ?? 0,
        status: input.status ?? 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      vehicles.set(vehicle.id, vehicle);
      return vehicle;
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
      const updated: Vehicle = {
        ...existing,
        ...input,
        modelYear: input.modelYear ?? undefined,
        updatedAt: new Date().toISOString(),
      };
      if (input.plate) {
        updated.plate = input.plate.toUpperCase();
      }
      vehicles.set(id, updated);
      return updated;
    },
    async delete(id: string): Promise<void> {
      if (!vehicles.has(id)) {
        throw new Error('Veículo não encontrado.');
      }
      vehicles.delete(id);
    },
  };
}

function appWith(repository?: VehicleRepository): FastifyInstance {
  const app = buildApp();
  openApps.push(app);
  registerVehiclesRoutes(
    app,
    createVehiclesService({ repository: repository ?? makeRepository() }),
  );
  return app;
}

describe('POST /vehicles', () => {
  it('cadastra um veículo e devolve os dados', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/vehicles',
      payload: {
        plate: 'ABC-1234',
        brand: 'Chevrolet',
        model: 'Onix',
        modelYear: 2022,
        initialOdometerKm: 10000,
      },
    });
    expect(response.statusCode).toBe(201);
    const body = vehicleSchema.parse(response.json());
    expect(body.plate).toBe('ABC-1234');
    expect(body.brand).toBe('Chevrolet');
    expect(body.status).toBe('active');
  });

  it('rejeita placa duplicada', async () => {
    const existing = makeVehicle({ plate: 'XYZ-9999' });
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'POST',
      url: '/vehicles',
      payload: {
        plate: 'xyz-9999',
        brand: 'Chevrolet',
        model: 'Onix',
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'VEHICLE_ALREADY_EXISTS' });
  });

  it('rejeita dados inválidos', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/vehicles',
      payload: { plate: '', brand: '', model: '' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('GET /vehicles', () => {
  it('lista veículos com paginação', async () => {
    const seed = Array.from({ length: 5 }, (_, i) => makeVehicle({ plate: `VEH-${1000 + i}` }));
    const repository = makeRepository(seed);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: '/vehicles?page=1&pageSize=2',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(2);
  });

  it('filtra por placa e status', async () => {
    const seed = [
      makeVehicle({ plate: 'UNICO-0001', status: 'active' }),
      makeVehicle({ plate: 'UNICO-0002', status: 'maintenance' }),
    ];
    const repository = makeRepository(seed);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: '/vehicles?search=unico-0001&status=active',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(1);
    expect(body.items[0].plate).toBe('UNICO-0001');
  });
});

describe('GET /vehicles/:id', () => {
  it('devolve o veículo existente', async () => {
    const existing = makeVehicle();
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: `/vehicles/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    const body = vehicleSchema.parse(response.json());
    expect(body.id).toBe(existing.id);
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'GET',
      url: `/vehicles/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
  });
});

describe('PUT /vehicles/:id', () => {
  it('atualiza o veículo', async () => {
    const existing = makeVehicle({ plate: 'OLD-0001' });
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'PUT',
      url: `/vehicles/${existing.id}`,
      payload: { brand: 'Fiat', model: 'Mobi' },
    });
    expect(response.statusCode).toBe(200);
    const body = vehicleSchema.parse(response.json());
    expect(body.brand).toBe('Fiat');
    expect(body.model).toBe('Mobi');
    expect(body.plate).toBe('OLD-0001');
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'PUT',
      url: `/vehicles/${crypto.randomUUID()}`,
      payload: { brand: 'Fiat' },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe('DELETE /vehicles/:id', () => {
  it('remove o veículo', async () => {
    const existing = makeVehicle();
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'DELETE',
      url: `/vehicles/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ok: true });
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'DELETE',
      url: `/vehicles/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
  });
});
