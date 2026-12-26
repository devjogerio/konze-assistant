import { z } from 'zod';

export const AI_SERVICE_NAME = 'konze-ai' as const;

/** Resposta de /health do serviço Python (services/ai). */
export const aiHealthSchema = z.object({
  status: z.literal('ok'),
  service: z.literal(AI_SERVICE_NAME),
  version: z.string().min(1),
});

/** Visão exposta pela API Node sobre o serviço Python, sem vazar endereços internos. */
export const aiServiceStatusSchema = z.object({
  status: z.enum(['online', 'offline']),
  configured: z.boolean(),
  service: z.string().nullable(),
  version: z.string().nullable(),
  detail: z.string().nullable(),
});

export const assistantQuestionSchema = z.object({
  question: z.string().trim().min(2).max(1_000),
});

/** Resposta do atendimento por FAQ; `handoff` indica transferência para humano. */
export const assistantAnswerSchema = z.object({
  answer: z.string(),
  matched_id: z.string().nullable(),
  source: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  handoff: z.boolean(),
  suggestions: z.array(z.string()),
});

export type AiHealth = z.infer<typeof aiHealthSchema>;
export type AiServiceStatus = z.infer<typeof aiServiceStatusSchema>;
export type AssistantQuestion = z.infer<typeof assistantQuestionSchema>;
export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>;
