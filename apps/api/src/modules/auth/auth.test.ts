import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../../app';
import { hashPassword, signSession } from '@konze/core';
import { registerAuthRoutes } from './routes';
import { createAuthService } from './service';
import type { AuthRepository, AuthUser } from './repository';
import { userSchema } from '@konze/contracts';

const SECRET = 'teste-de-chave-secreta-com-mais-de-32-karacteres';

const openApps: FastifyInstance[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

function makeRepository(seed?: AuthUser[]): AuthRepository {
  const users = new Map<string, AuthUser>((seed ?? []).map((user) => [user.id, user]));
  return {
    async findUserByEmail(email: string): Promise<AuthUser | null> {
      return Array.from(users.values()).find((user) => user.email === email) ?? null;
    },
    async findUserById(id: string): Promise<AuthUser | null> {
      return users.get(id) ?? null;
    },
    async countUsers(): Promise<number> {
      return users.size;
    },
    async createUser(input): Promise<AuthUser> {
      const id = crypto.randomUUID();
      const user: AuthUser = {
        id,
        name: input.name,
        email: input.email,
        role: input.role,
        isActive: input.isActive ?? true,
        createdAt: new Date().toISOString(),
        passwordHash: input.passwordHash,
      };
      users.set(id, user);
      return user;
    },
    async insertAuditLog(): Promise<void> {
      return;
    },
  };
}

function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: crypto.randomUUID(),
    name: 'Ana Teste',
    email: 'ana@konze.test',
    role: 'operator',
    isActive: true,
    createdAt: new Date().toISOString(),
    passwordHash:
      'scrypt:v1:' +
      Buffer.alloc(24).toString('base64') +
      ':' +
      Buffer.alloc(32).toString('base64'),
    ...overrides,
  };
}

function makeService(repository?: AuthRepository) {
  return createAuthService({
    repository: repository ?? makeRepository(),
    secret: SECRET,
    ttlMinutes: 60,
  });
}

function appWith(service = makeService()): FastifyInstance {
  const app = buildApp();
  openApps.push(app);
  registerAuthRoutes(app, service);
  return app;
}

function extractSetCookie(
  headers: Record<string, string | string[] | undefined>,
): string | undefined {
  const value = headers['set-cookie'];
  return Array.isArray(value) ? value[0] : value;
}

async function seedUser(
  repository: AuthRepository,
  overrides: Partial<AuthUser> = {},
): Promise<AuthUser> {
  const input = {
    ...makeUser(overrides),
    passwordHash: await hashPassword('SenhaMuitoForte123'),
    isActive: overrides.isActive ?? true,
  };
  return repository.createUser({
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    role: input.role,
    isActive: input.isActive,
  });
}

describe('POST /auth/register', () => {
  it('cadastra um usuário e devolve os dados sem a senha', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'Ana Silva', email: 'ana@konze.test', password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(201);
    const body = userSchema.parse(response.json());
    expect(body.name).toBe('Ana Silva');
    expect(body.email).toBe('ana@konze.test');
    expect(body.role).toBe('admin'); // bootstrap: primeiro usuário é administrador
    expect(body.isActive).toBe(true);
  });

  it('o primeiro usuário cadastrado vira admin (bootstrap)', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'Admin', email: 'admin@konze.test', password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(201);
    expect(userSchema.parse(response.json()).role).toBe('admin');
  });

  it('não promove o segundo cadastro a admin sem um admin autenticado', async () => {
    const app = appWith();
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'Um', email: 'um@konze.test', password: 'SenhaMuitoForte123' },
    });
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        name: 'Dois',
        email: 'dois@konze.test',
        role: 'admin',
        password: 'SenhaMuitoForte123',
      },
    });
    expect(response.statusCode).toBe(201);
    expect(userSchema.parse(response.json()).role).toBe('operator');
  });

  it('rejeita cadastro com e-mail duplicado', async () => {
    const repository = makeRepository([makeUser()]);
    const app = appWith(makeService(repository));
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'Outro', email: 'ana@konze.test', password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'USER_ALREADY_EXISTS' });
  });

  it('rejeita senha menor que 12 caracteres', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'X', email: 'x@konze.test', password: 'curta123' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejeita e-mail inválido', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: 'X', email: 'não-é-e-mail', password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('autentica credenciais válidas e define o cookie de sessão', async () => {
    const repository = makeRepository();
    const user = await seedUser(repository);
    const app = appWith(makeService(repository));
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: user.email, password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.sessionStarted).toBe(true);
    expect(userSchema.parse(body.user).id).toBe(user.id);
    const cookie = extractSetCookie(
      response.headers as Record<string, string | string[] | undefined>,
    );
    expect(cookie).toMatch(/^konze_session=[^;]+; Path=\/; HttpOnly; SameSite=Lax;/);
  });

  it('rejeita senha incorreta', async () => {
    const repository = makeRepository();
    await seedUser(repository);
    const app = appWith(makeService(repository));
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'ana@konze.test', password: 'SenhaErradaMuitoForte123' },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('rejeita e-mail não cadastrado', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'ninguem@konze.test', password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('rejeita usuário inativo', async () => {
    const repository = makeRepository();
    const user = await seedUser(repository, { isActive: false });
    const app = appWith(makeService(repository));
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: user.email, password: 'SenhaMuitoForte123' },
    });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ code: 'USER_INACTIVE' });
  });

  it('rejeita corpo inválido', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: 'não-é-e-mail', password: 'x' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('POST /auth/logout', () => {
  it('limpa o cookie de sessão', async () => {
    const app = appWith();
    const response = await app.inject({ method: 'POST', url: '/auth/logout' });
    expect(response.statusCode).toBe(200);
    const cookie = extractSetCookie(
      response.headers as Record<string, string | string[] | undefined>,
    );
    expect(cookie).toMatch(/^konze_session=;.*Max-Age=0/);
  });
});

describe('GET /auth/me', () => {
  it('devolve o usuário da sessão válida', async () => {
    const repository = makeRepository();
    const user = await seedUser(repository);
    const service = makeService(repository);
    const { token } = await service.login({ email: user.email, password: 'SenhaMuitoForte123' });
    const app = appWith(service);
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { cookie: `konze_session=${token}` },
    });
    expect(response.statusCode).toBe(200);
    const body = userSchema.parse(response.json());
    expect(body.email).toBe(user.email);
    expect(body.role).toBe(user.role);
  });

  it('retorna 401 sem cookie de sessão', async () => {
    const app = appWith();
    const response = await app.inject({ method: 'GET', url: '/auth/me' });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('retorna 401 com token inválido', async () => {
    const app = appWith();
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { cookie: 'konze_session=invalido' },
    });
    expect(response.statusCode).toBe(401);
  });

  it('retorna 401 com token de usuário inativo', async () => {
    const repository = makeRepository();
    await seedUser(repository, { isActive: false });
    const service = makeService(repository);
    const forged = signSession(
      { sub: 'qualquer-id', email: 'ana@konze.test', role: 'operator' },
      SECRET,
      60,
    );
    const app = appWith(service);
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { cookie: `konze_session=${forged}` },
    });
    expect(response.statusCode).toBe(401);
  });
});
