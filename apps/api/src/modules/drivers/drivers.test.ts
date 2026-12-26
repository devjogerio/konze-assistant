import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../app';
import { registerDriversRoutes } from './routes';
import { createDriversService } from './service';
import type { DriverRepository } from './repository';
import type { Driver } from '@konze/contracts';
import { driverSchema } from '@konze/contracts';

const openApps: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

function makeDriver(overrides: Partial<Driver> = {}): Driver {
  return {
    id: crypto.randomUUID(),
    name: 'Ana Silva',
    phoneE164: '+5511999999999',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeRepository(seed?: Driver[]): DriverRepository {
  const drivers = new Map<string, Driver>((seed ?? []).map((d) => [d.id, d]));
  return {
    async findById(id: string): Promise<Driver | null> {
      return drivers.get(id) ?? null;
    },
    async findByPhone(phoneE164: string): Promise<Driver | null> {
      return Array.from(drivers.values()).find((d) => d.phoneE164 === phoneE164) ?? null;
    },
    async findAll(params): Promise<{ readonly items: readonly Driver[]; readonly total: number }> {
      let items = Array.from(drivers.values());
      if (params.search) {
        const term = params.search.toLowerCase();
        items = items.filter((d) => d.name.toLowerCase().includes(term));
      }
      if (params.isActive !== null && params.isActive !== undefined) {
        items = items.filter((d) => d.isActive === params.isActive);
      }
      const total = items.length;
      const page = Math.max(1, params.page);
      const pageSize = Math.min(100, Math.max(1, params.pageSize));
      items = items.slice((page - 1) * pageSize, page * pageSize);
      return { items, total };
    },
    async create(input): Promise<Driver> {
      if (await this.findByPhone(input.phoneE164)) {
        throw new Error(`Já existe um motorista com o telefone ${input.phoneE164}.`);
      }
      const driver: Driver = {
        id: crypto.randomUUID(),
        name: input.name,
        phoneE164: input.phoneE164,
        isActive: input.isActive ?? true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      drivers.set(driver.id, driver);
      return driver;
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
      const updated: Driver = { ...existing, ...input, updatedAt: new Date().toISOString() };
      drivers.set(id, updated);
      return updated;
    },
    async delete(id: string): Promise<void> {
      if (!drivers.has(id)) {
        throw new Error('Motorista não encontrado.');
      }
      drivers.delete(id);
    },
  };
}

function appWith(repository?: DriverRepository): FastifyInstance {
  const app = buildApp();
  openApps.push(app);
  registerDriversRoutes(app, createDriversService({ repository: repository ?? makeRepository() }));
  return app;
}

describe('POST /drivers', () => {
  it('cadastra um motorista e devolve os dados', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/drivers',
      payload: {
        name: 'Ana Silva',
        phoneE164: '+5511999999999',
      },
    });
    expect(response.statusCode).toBe(201);
    const body = driverSchema.parse(response.json());
    expect(body.name).toBe('Ana Silva');
    expect(body.phoneE164).toBe('+5511999999999');
    expect(body.isActive).toBe(true);
  });

  it('rejeita telefone duplicado', async () => {
    const existing = makeDriver({ phoneE164: '+5511888888888' });
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'POST',
      url: '/drivers',
      payload: {
        name: 'Outro',
        phoneE164: '+5511888888888',
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'DRIVER_ALREADY_EXISTS' });
  });

  it('rejeita dados inválidos', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/drivers',
      payload: { name: 'A', phoneE164: '' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('GET /drivers', () => {
  it('lista motoristas com paginação', async () => {
    const seed = Array.from({ length: 5 }, (_, i) =>
      makeDriver({ name: `Motorista ${i}`, phoneE164: `+55119000000${i}` }),
    );
    const repository = makeRepository(seed);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: '/drivers?page=1&pageSize=2',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(2);
  });

  it('filtra por nome e isActive', async () => {
    const seed = [
      makeDriver({ name: 'João Ativo', isActive: true }),
      makeDriver({ name: 'João Inativo', isActive: false }),
    ];
    const repository = makeRepository(seed);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: '/drivers?search=joão&isActive=true',
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.total).toBe(1);
    expect(body.items[0].isActive).toBe(true);
  });
});

describe('GET /drivers/:id', () => {
  it('devolve o motorista existente', async () => {
    const existing = makeDriver();
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'GET',
      url: `/drivers/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    const body = driverSchema.parse(response.json());
    expect(body.id).toBe(existing.id);
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'GET',
      url: `/drivers/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'DRIVER_NOT_FOUND' });
  });
});

describe('PUT /drivers/:id', () => {
  it('atualiza o motorista', async () => {
    const existing = makeDriver({ name: 'Antigo' });
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'PUT',
      url: `/drivers/${existing.id}`,
      payload: { name: 'Novo Nome', isActive: false },
    });
    expect(response.statusCode).toBe(200);
    const body = driverSchema.parse(response.json());
    expect(body.name).toBe('Novo Nome');
    expect(body.isActive).toBe(false);
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'PUT',
      url: `/drivers/${crypto.randomUUID()}`,
      payload: { name: 'Novo' },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe('DELETE /drivers/:id', () => {
  it('remove o motorista', async () => {
    const existing = makeDriver();
    const repository = makeRepository([existing]);
    const app = appWith(repository);
    const response = await app.inject({
      method: 'DELETE',
      url: `/drivers/${existing.id}`,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ok: true });
  });

  it('retorna 404 quando não encontrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'DELETE',
      url: `/drivers/${crypto.randomUUID()}`,
    });
    expect(response.statusCode).toBe(404);
  });
});
