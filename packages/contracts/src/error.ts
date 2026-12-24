import { z } from 'zod';

/** Formato único de erro para que o painel e os logs consigam correlacionar falhas. */
export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  requestId: z.string().optional(),
  details: z.unknown().optional(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
