import { z } from 'zod';

/** Papéis de acesso ao painel, espelhando o enum `user_role` do banco de dados. */
export const userRoleSchema = z.enum(['admin', 'manager', 'operator', 'finance']);
export type UserRole = z.infer<typeof userRoleSchema>;

/** Cadastro de um novo usuário do painel (senha mínima de 12 caracteres, §5 de segurança/LGPD). */
export const registerUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(12).max(128),
  role: userRoleSchema.optional(),
});

export type RegisterUserInput = z.infer<typeof registerUserSchema>;

/** Autenticação de usuário do painel por e-mail e senha. */
export const loginUserSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export type LoginUserInput = z.infer<typeof loginUserSchema>;

/** Usuário exposto às camadas de interface (senha nunca é devolvida). */
export const userSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  role: userRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
});

export type User = z.infer<typeof userSchema>;

/** Resultado de autenticação: usuário mais indicação de que a sessão foi estabelecida via cookie. */
export const authSessionSchema = z.object({
  user: userSchema,
  sessionStarted: z.boolean(),
});

export type AuthSession = z.infer<typeof authSessionSchema>;

/** Códigos de erro usados pelo módulo de autenticação. */
export const authErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'USER_ALREADY_EXISTS',
  'USER_NOT_FOUND',
  'INVALID_CREDENTIALS',
  'USER_INACTIVE',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'AUTH_NOT_CONFIGURED',
  'SERVER_ERROR',
]);

export type AuthErrorCode = z.infer<typeof authErrorCodeSchema>;

export const authErrorSchema = z.object({
  code: authErrorCodeSchema,
  message: z.string().min(1),
  requestId: z.string().optional(),
});

export type AuthError = z.infer<typeof authErrorSchema>;
