import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { loadApiEnv } from '../../config/env';
import { apiErrorSchema, loginUserSchema, registerUserSchema, userSchema } from '@konze/contracts';
import type { AuthErrorCode } from '@konze/contracts';
import type { AuthService } from './service';
import { AuthError } from './service';

const COOKIE_NAME = 'konze_session';

const STATUS_BY_CODE: Record<AuthErrorCode, number> = {
  VALIDATION_ERROR: 400,
  USER_ALREADY_EXISTS: 409,
  USER_NOT_FOUND: 404,
  INVALID_CREDENTIALS: 401,
  USER_INACTIVE: 401,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  AUTH_NOT_CONFIGURED: 503,
  SERVER_ERROR: 500,
};

/** Lê o token de sessão do cabeçalho Cookie (sem depender de plugin de cookies). */
function extractSessionToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) {
    return null;
  }
  const match = cookieHeader.match(/(?:^|;\s*)konze_session=([^;]*)/);
  return match ? match[1] || null : null;
}

/** Define (ou remove, quando token é nulo) o cookie de sessão httpOnly. */
function setSessionCookie(
  reply: FastifyReply,
  env: ReturnType<typeof loadApiEnv>,
  token: string | null,
  maxAgeSeconds: number,
): void {
  const secure = env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=${token ?? ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure && token) {
    parts.push('Secure');
  }
  reply.header('Set-Cookie', parts.join('; '));
}

function handleAuthError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  if (error instanceof AuthError) {
    const status = STATUS_BY_CODE[error.code] ?? 500;
    return reply.code(status).send(
      apiErrorSchema.parse({
        code: error.code,
        message: error.message,
        requestId: request.id,
      }),
    );
  }
  request.log.error(error, 'Erro inesperado na autenticação.');
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: 'SERVER_ERROR',
      message: 'Erro interno de autenticação.',
      requestId: request.id,
    }),
  );
}

/** Registra as rotas de autenticação sob `/api/v1/auth/*`. */
export function registerAuthRoutes(app: FastifyInstance, service: AuthService): void {
  const env = loadApiEnv();
  const maxAgeSeconds = Math.max(1, Math.floor(Number(env.SESSION_TTL_MINUTES) * 60));

  app.post('/auth/register', async (request, reply) => {
    const parsed = registerUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados de cadastro inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { user } = await service.register(parsed.data);
      return reply.code(201).send(userSchema.parse(user));
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });

  app.post('/auth/login', async (request, reply) => {
    const parsed = loginUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Informe e-mail e senha.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { user, token } = await service.login(parsed.data);
      setSessionCookie(reply, env, token, maxAgeSeconds);
      return reply.code(200).send({ user: userSchema.parse(user), sessionStarted: true });
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });

  app.post('/auth/logout', async (_request, reply) => {
    setSessionCookie(reply, env, null, 0);
    return reply.code(200).send({ ok: true });
  });

  app.get('/auth/me', async (request, reply) => {
    const token = extractSessionToken(request.headers.cookie);
    if (!token) {
      return reply.code(401).send(
        apiErrorSchema.parse({
          code: 'UNAUTHENTICATED',
          message: 'Sessão não encontrada. Faça login novamente.',
          requestId: request.id,
        }),
      );
    }
    try {
      const user = await service.authenticate(token);
      return reply.code(200).send(userSchema.parse(user));
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });
}
