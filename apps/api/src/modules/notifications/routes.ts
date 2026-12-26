import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import {
  apiErrorSchema,
  insertOutboxNotificationSchema,
  outboxNotificationSchema,
  paginationQuerySchema,
} from '@konze/contracts';
import type { NotificationsService } from './service';
import type { NotificationStatus } from '@konze/contracts';

const STATUS_BY_MESSAGE: Record<string, number> = {
  'Notificação não encontrada.': 404,
  'Somente notificações falhadas podem ser reprocessadas.': 400,
};

function handleNotificationError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  if (error instanceof Error) {
    const message = error.message;
    const status = STATUS_BY_MESSAGE[message] ?? 500;
    return reply.code(status).send(
      apiErrorSchema.parse({
        code: status === 404 ? 'NOT_FOUND' : 'SERVER_ERROR',
        message,
        requestId: request.id,
      }),
    );
  }
  request.log.error(error, 'Erro inesperado nas notificações.');
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: 'SERVER_ERROR',
      message: 'Erro interno nas notificações.',
      requestId: request.id,
    }),
  );
}

/** Registra as rotas de notificações sob `/api/v1/notifications/*`. */
export function registerNotificationsRoutes(
  app: FastifyInstance,
  service: NotificationsService,
): void {
  app.get('/notifications/outbox', async (request, reply) => {
    const parsed = paginationQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Parâmetros de listagem inválidos.',
          requestId: request.id,
        }),
      );
    }
    const query = request.query as {
      status?: string;
    };
    const { items, total } = await service.list({
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      status: (query.status ?? null) as NotificationStatus | null,
    });
    return reply.code(200).send({
      items: items.map((item) => outboxNotificationSchema.parse(item)),
      total,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
  });

  app.post('/notifications/outbox', async (request, reply) => {
    const parsed = insertOutboxNotificationSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados da notificação inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { notification } = await service.create(parsed.data);
      return reply.code(201).send(outboxNotificationSchema.parse(notification));
    } catch (error) {
      return handleNotificationError(reply, request, error);
    }
  });

  app.post('/notifications/outbox/:id/retry', async (request, reply) => {
    try {
      const { notification } = await service.retry((request.params as { readonly id: string }).id);
      return reply.code(200).send(outboxNotificationSchema.parse(notification));
    } catch (error) {
      return handleNotificationError(reply, request, error);
    }
  });
}
