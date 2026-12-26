import { loginUserSchema, registerUserSchema } from '@konze/contracts';
import type { AuthErrorCode, UserRole } from '@konze/contracts';
import { hashPassword, verifyPassword, isPasswordUnset } from '@konze/core';
import { signSession, verifySession } from '@konze/core';
import type { z } from 'zod';
import type { AuthRepository, AuthUser } from './repository';

const MIN_SECRET_LENGTH = 32;

/** Erros de autenticação com código estável para o cliente e para os testes. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

/** Usuário sem o hash de senha, seguro para devolver em respostas HTTP. */
export interface PublicUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly createdAt: string;
}

export function toPublicUser(user: AuthUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export interface AuthServiceDeps {
  readonly repository: AuthRepository;
  /** Segredo de assinatura do token de sessão (mínimo 32 caracteres). */
  readonly secret: string;
  readonly ttlMinutes: number;
  readonly auditLog?: (params: {
    readonly actorUserId: string | null;
    readonly action: string;
    readonly entityType: string;
    readonly entityId?: string | null;
    readonly metadata?: Record<string, unknown>;
  }) => Promise<void>;
}

export interface AuthService {
  readonly register: (
    input: z.infer<typeof registerUserSchema> & { readonly requestedRole?: UserRole },
    actorRole?: UserRole,
  ) => Promise<{ readonly user: PublicUser }>;
  readonly login: (
    input: z.infer<typeof loginUserSchema>,
  ) => Promise<{ readonly user: PublicUser; readonly token: string }>;
  /** Valida um token de sessão e devolve o usuário, ou lança AuthError('UNAUTHENTICATED'). */
  readonly authenticate: (token: string) => Promise<PublicUser>;
}

/** Serviço de autenticação: regras de cadastro, login e validação de sessão. */
export function createAuthService(deps: AuthServiceDeps): AuthService {
  const configured = deps.secret.length >= MIN_SECRET_LENGTH;

  function requireConfigured(): void {
    if (!configured) {
      throw new AuthError(
        'AUTH_NOT_CONFIGURED',
        'Autenticação não configurada: AUTH_SECRET deve ter pelo menos 32 caracteres.',
      );
    }
  }

  async function audit(
    actorUserId: string | null,
    action: string,
    entityType: string,
    entityId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await deps.auditLog?.({ actorUserId, action, entityType, entityId, metadata });
  }

  async function register(
    input: z.infer<typeof registerUserSchema> & { readonly requestedRole?: UserRole },
    actorRole?: UserRole,
  ): Promise<{ readonly user: PublicUser }> {
    requireConfigured();
    registerUserSchema.parse(input);

    const isFirst = (await deps.repository.countUsers()) === 0;
    let role: UserRole = input.role ?? 'operator';
    if (isFirst) {
      role = 'admin'; // bootstrap: o primeiro usuário do painel é administrador
    } else if ((role === 'admin' || role === 'manager') && actorRole !== 'admin') {
      role = 'operator';
    }

    const existing = await deps.repository.findUserByEmail(input.email);
    if (existing) {
      throw new AuthError('USER_ALREADY_EXISTS', 'Já existe um usuário com este e-mail.');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await deps.repository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role,
    });
    await audit(null, 'auth.user.registered', 'user', created.id, { role, isFirst: isFirst });
    return { user: toPublicUser(created) };
  }

  async function login(input: z.infer<typeof loginUserSchema>): Promise<{
    readonly user: PublicUser;
    readonly token: string;
  }> {
    requireConfigured();
    loginUserSchema.parse(input);

    const user = await deps.repository.findUserByEmail(input.email);
    if (!user) {
      throw new AuthError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }
    if (!user.isActive) {
      throw new AuthError('USER_INACTIVE', 'Usuário inativo. Procure o administrador do painel.');
    }
    if (isPasswordUnset(user.passwordHash)) {
      throw new AuthError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }
    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AuthError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');
    }

    const token = signSession(
      { sub: user.id, email: user.email, role: user.role },
      deps.secret,
      deps.ttlMinutes,
    );
    await audit(user.id, 'auth.session.started', 'user', user.id);
    return { user: toPublicUser(user), token };
  }

  async function authenticate(token: string): Promise<PublicUser> {
    requireConfigured();
    const payload = verifySession(token, deps.secret);
    if (!payload) {
      throw new AuthError('UNAUTHENTICATED', 'Sessão inválida ou expirada.');
    }
    const user = await deps.repository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new AuthError('UNAUTHENTICATED', 'Sessão inválida ou expirada.');
    }
    return toPublicUser(user);
  }

  return { register, login, authenticate };
}
