import { whatsAppStatusSchema } from '@konze/contracts';
import type { FastifyInstance } from 'fastify';

import type { WhatsAppProvider } from '../integrations/whatsapp/types';

/**
 * Status do provedor ativo e disparo do pareamento WPPConnect.
 * Antes de produção, estas rotas devem ficar atrás de autenticação administrativa
 * (o QR Code permite conectar um aparelho à conta pareada).
 */
export function registerWhatsAppRoutes(app: FastifyInstance, provider: WhatsAppProvider): void {
  app.get('/whatsapp/status', async () => whatsAppStatusSchema.parse(provider.status()));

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
