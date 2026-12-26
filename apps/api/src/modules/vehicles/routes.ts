import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import {
  apiErrorSchema,
  insertVehicleSchema,
  paginationQuerySchema,
  updateVehicleSchema,
  vehicleSchema,
} from '@konze/contracts';
import type { VehiclesService } from './service';

function handleVehicleError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  if (error instanceof Error) {
    const message = error.message;
    const isAlready = message.startsWith('Já existe um veículo');
    const status = isAlready ? 409 : message === 'Veículo não encontrado.' ? 404 : 500;
    const code = isAlready
      ? 'VEHICLE_ALREADY_EXISTS'
      : status === 404
        ? 'VEHICLE_NOT_FOUND'
        : 'SERVER_ERROR';
    return reply.code(status).send(
      apiErrorSchema.parse({
        code,
        message,
        requestId: request.id,
      }),
    );
  }
  request.log.error(error, 'Erro inesperado nos veículos.');
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: 'SERVER_ERROR',
      message: 'Erro interno nos veículos.',
      requestId: request.id,
    }),
  );
}

/** Registra as rotas de veículos sob `/api/v1/vehicles/*`. */
export function registerVehiclesRoutes(app: FastifyInstance, service: VehiclesService): void {
  app.get('/vehicles', async (request, reply) => {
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
      status: (request.query as { status?: string }).status ?? null,
    });
    return reply.code(200).send({
      items: items.map((item) => vehicleSchema.parse(item)),
      total,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
  });

  app.post('/vehicles', async (request, reply) => {
    const parsed = insertVehicleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados do veículo inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { vehicle } = await service.register(parsed.data);
      return reply.code(201).send(vehicleSchema.parse(vehicle));
    } catch (error) {
      return handleVehicleError(reply, request, error);
    }
  });

  app.get('/vehicles/:id', async (request, reply) => {
    try {
      const vehicle = await service.get((request.params as { readonly id: string }).id);
      return reply.code(200).send(vehicleSchema.parse(vehicle));
    } catch (error) {
      return handleVehicleError(reply, request, error);
    }
  });

  app.put('/vehicles/:id', async (request, reply) => {
    const parsed = updateVehicleSchema.safeParse(request.body);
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
      const { vehicle } = await service.update(
        (request.params as { readonly id: string }).id,
        parsed.data,
      );
      return reply.code(200).send(vehicleSchema.parse(vehicle));
    } catch (error) {
      return handleVehicleError(reply, request, error);
    }
  });

  app.delete('/vehicles/:id', async (request, reply) => {
    try {
      await service.remove((request.params as { readonly id: string }).id);
      return reply.code(200).send({ ok: true });
    } catch (error) {
      return handleVehicleError(reply, request, error);
    }
  });
}
