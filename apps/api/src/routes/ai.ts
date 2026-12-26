import { assistantQuestionSchema } from '@konze/contracts';
import type { FastifyInstance } from 'fastify';

import type { AiClient } from '../integrations/ai/client';

/** Expõe o status do serviço Python e um proxy autenticável (a proteger na Fase 1). */
export function registerAiRoutes(app: FastifyInstance, ai: AiClient): void {
  app.get('/ai/status', async () => ai.status());

  app.post('/ai/assistant/answer', async (request, reply) => {
    const parsed = assistantQuestionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Informe uma pergunta entre 2 e 1000 caracteres.',
      });
    }
    try {
      return await ai.ask(parsed.data.question);
    } catch (error) {
      request.log.warn({ err: error }, 'Serviço Python de IA indisponível');
      return reply.code(503).send({
        code: 'AI_UNAVAILABLE',
        message: 'Atendimento automático indisponível no momento. Tente novamente em instantes.',
      });
    }
  });
}
