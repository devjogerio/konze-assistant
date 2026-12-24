import { PLAN_CODES } from '@konze/core';
import { z } from 'zod';

export const planCodeSchema = z.enum(PLAN_CODES);

/** Paginação padrão das listagens do painel; limites evitam consultas sem controle. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
