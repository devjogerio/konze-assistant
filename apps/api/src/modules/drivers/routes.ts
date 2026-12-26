import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import {
  apiErrorSchema,
  insertDriverSchema,
  paginationQuerySchema,
  driverSchema,
  updateDriverSchema,
} from '@konze/contracts';
import type { DriversService } from './service';

function handleDriverError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  if (error instanceof Error) {
    const message = error.message;
    const isAlready = message.startsWith('Já existe um motorista');
    const status = isAlready ? 409 : message === 'Motorista não encontrado.' ? 404 : 500;
    const code = isAlready
      ? 'DRIVER_ALREADY_EXISTS'
      : status === 404
        ? 'DRIVER_NOT_FOUND'
        : 'SERVER_ERROR';
    return reply.code(status).send(
      apiErrorSchema.parse({
        code,
        message,
        requestId: request.id,
      }),
    );
  }
  request.log.error(error, 'Erro inesperado nos motoristas.');
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: 'SERVER_ERROR',
      message: 'Erro interno nos motoristas.',
      requestId: request.id,
    }),
  );
}

/** Registra as rotas de motoristas sob `/api/v1/drivers/*`. */
export function registerDriversRoutes(app: FastifyInstance, service: DriversService): void {
  app.get('/drivers', async (request, reply) => {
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
    const { items, total } = await service.list({
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      search: (request.query as { search?: string }).search ?? null,
      isActive: (request.query as { isActive?: string }).isActive
        ? (request.query as { isActive?: string }).isActive === 'true'
        : null,
    });
    return reply.code(200).send({
      items: items.map((item) => driverSchema.parse(item)),
      total,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
  });

  app.post('/drivers', async (request, reply) => {
    const parsed = insertDriverSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados do motorista inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { driver } = await service.register(parsed.data);
      return reply.code(201).send(driverSchema.parse(driver));
    } catch (error) {
      return handleDriverError(reply, request, error);
    }
  });

  app.get('/drivers/:id', async (request, reply) => {
    try {
      const driver = await service.get((request.params as { readonly id: string }).id);
      return reply.code(200).send(driverSchema.parse(driver));
    } catch (error) {
      return handleDriverError(reply, request, error);
    }
  });

  app.put('/drivers/:id', async (request, reply) => {
    const parsed = updateDriverSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados de atualização inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { driver } = await service.update(
        (request.params as { readonly id: string }).id,
        parsed.data,
      );
      return reply.code(200).send(driverSchema.parse(driver));
    } catch (error) {
      return handleDriverError(reply, request, error);
    }
  });

  app.delete('/drivers/:id', async (request, reply) => {
    try {
      await service.remove((request.params as { readonly id: string }).id);
      return reply.code(200).send({ ok: true });
    } catch (error) {
      return handleDriverError(reply, request, error);
    }
  });
}
