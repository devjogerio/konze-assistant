import { z } from 'zod';

export const API_SERVICE_NAME = 'konze-api' as const;

/** Contrato público do healthcheck usado pelo painel e pelos monitores. */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal(API_SERVICE_NAME),
  version: z.string().min(1),
  timestamp: z.string().min(1),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
