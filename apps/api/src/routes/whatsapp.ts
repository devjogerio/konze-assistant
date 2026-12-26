import {
  whatsAppConnectionSchema,
  whatsAppStatusSchema,
  whatsAppTemplateSchema,
} from '@konze/contracts';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import type { WhatsAppProvider } from '../integrations/whatsapp/types';

/**
 * Status do provedor ativo, envio de templates, verificação de conexão
 * e disparo do pareamento WPPConnect.
 * Antes de produção, estas rotas devem ficar atrás de autenticação administrativa
 * (o QR Code permite conectar um aparelho à conta pareada).
 */
export function registerWhatsAppRoutes(app: FastifyInstance, provider: WhatsAppProvider): void {
  app.get('/whatsapp/status', async () => whatsAppStatusSchema.parse(provider.status()));

  app.post('/whatsapp/templates', async (request: FastifyRequest, reply: FastifyReply) => {
    if (provider.name !== 'cloud_api' || typeof provider.sendTemplate === 'undefined') {
      return reply.code(409).send({
        code: 'PROVIDER_WITHOUT_TEMPLATES',
        message: 'O provedor ativo não suporta envio de templates da Cloud API.',
      });
    }

    const parsed = whatsAppTemplateSchema
      .pick({ name: true, category: true, language: true, components: true })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Dados do template inválidos.',
      });
    }

    const to = (request.body as { readonly to?: string }).to;
    if (!to) {
      return reply.code(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Destinatário (to) é obrigatório.',
      });
    }

    try {
      await provider.sendTemplate({
        to,
        templateName: parsed.data.name,
        languageCode: parsed.data.language,
        components: parsed.data.components,
      });
      return reply.code(200).send({ status: 'sent', template: parsed.data.name });
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        'retryable' in error &&
        'statusCode' in error
      ) {
        const classified = error as {
          readonly code: string;
          readonly message: string;
          readonly retryable: boolean;
          readonly statusCode: number;
        };
        return reply.code(classified.statusCode >= 500 ? 500 : 400).send({
          code: classified.code,
          message: classified.message,
          retryable: classified.retryable,
        });
      }
      return reply.code(500).send({
        code: 'unknown',
        message: error instanceof Error ? error.message : String(error),
        retryable: false,
      });
    }
  });

  app.get('/whatsapp/templates', async () => {
    // Em Fase 1, a listagem de templates é delegada à Cloud API via painel da Meta.
    return { templates: [], note: 'Consulte o painel da Meta para templates aprovados.' };
  });

  app.get('/whatsapp/verify-connection', async (_, reply: FastifyReply) => {
    if (provider.name !== 'cloud_api' || typeof provider.verifyConnection !== 'function') {
      return reply.code(409).send({
        code: 'PROVIDER_WITHOUT_CONNECTION',
        message: 'O provedor ativo não suporta verificação de conexão da Cloud API.',
      });
    }
    const connection = await provider.verifyConnection();
    return reply.code(200).send(whatsAppConnectionSchema.parse(connection));
  });

  app.post('/whatsapp/session/connect', async (request, reply) => {
    if (provider.name !== 'wppconnect') {
      return reply.code(409).send({
        code: 'PROVIDER_WITHOUT_SESSION',
        message: 'O provedor ativo não usa pareamento por QR Code.',
      });
    }
    const current = provider.status();
    if (
      current.state !== 'connected' &&
      current.state !== 'connecting' &&
      current.state !== 'qr_pending'
    ) {
      void provider.start().catch((error: unknown) => {
        request.log.warn({ err: error }, 'Falha ao iniciar sessão WPPConnect');
      });
    }
    return reply.code(202).send(whatsAppStatusSchema.parse(provider.status()));
  });
}
