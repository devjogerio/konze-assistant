import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import {
  apiErrorSchema,
  insertContractSchema,
  paginationQuerySchema,
  contractSchema,
  updateContractSchema,
} from '@konze/contracts';
import type { ContractsService } from './service';

const STATUS_BY_MESSAGE: Record<string, number> = {
  'Contrato não encontrado.': 404,
  'Veículo não encontrado.': 404,
  'Motorista não encontrado.': 404,
  'Este veículo já possui um contrato ativo.': 409,
  'Este motorista já possui um contrato ativo.': 409,
  'A data de encerramento deve ser posterior à de início.': 400,
};

function handleContractError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  if (error instanceof Error) {
    const message = error.message;
    const status = STATUS_BY_MESSAGE[message] ?? 500;
    const code =
      status === 404
        ? 'CONTRACT_NOT_FOUND'
        : status === 409
          ? 'CONTRACT_ALREADY_ACTIVE'
          : status === 400
            ? 'CONTRACT_INVALID'
            : 'SERVER_ERROR';
    return reply.code(status).send(
      apiErrorSchema.parse({
        code,
        message,
        requestId: request.id,
      }),
    );
  }
  request.log.error(error, 'Erro inesperado nos contratos.');
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: 'SERVER_ERROR',
      message: 'Erro interno nos contratos.',
      requestId: request.id,
    }),
  );
}

/** Registra as rotas de contratos sob `/api/v1/contracts/*`. */
export function registerContractsRoutes(app: FastifyInstance, service: ContractsService): void {
  app.get('/contracts', async (request, reply) => {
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
      search?: string;
      status?: string;
      vehicleId?: string;
      driverId?: string;
    };
    const { items, total } = await service.list({
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      search: query.search ?? null,
      status: query.status ?? null,
      vehicleId: query.vehicleId ?? null,
      driverId: query.driverId ?? null,
    });
    return reply.code(200).send({
      items: items.map((item) => contractSchema.parse(item)),
      total,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
    });
  });

  app.post('/contracts', async (request, reply) => {
    const parsed = insertContractSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: 'VALIDATION_ERROR',
          message: 'Dados do contrato inválidos.',
          requestId: request.id,
        }),
      );
    }
    try {
      const { contract } = await service.create(parsed.data);
      return reply.code(201).send(contractSchema.parse(contract));
    } catch (error) {
      return handleContractError(reply, request, error);
    }
  });

  app.get('/contracts/:id', async (request, reply) => {
    try {
      const contract = await service.get((request.params as { readonly id: string }).id);
      return reply.code(200).send(contractSchema.parse(contract));
    } catch (error) {
      return handleContractError(reply, request, error);
    }
  });

  app.put('/contracts/:id', async (request, reply) => {
    const parsed = updateContractSchema.safeParse(request.body);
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
      const { contract } = await service.update((request.params as { readonly id: string }).id, {
        status: parsed.data.status,
        endedAt: parsed.data.endedAt ?? null,
      });
      return reply.code(200).send(contractSchema.parse(contract));
    } catch (error) {
      return handleContractError(reply, request, error);
    }
  });

  app.delete('/contracts/:id', async (request, reply) => {
    try {
      const { contract } = await service.cancel((request.params as { readonly id: string }).id);
      return reply.code(200).send(contractSchema.parse(contract));
    } catch (error) {
      return handleContractError(reply, request, error);
    }
  });
}
