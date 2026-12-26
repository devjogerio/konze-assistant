import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import { loadApiEnv } from './config/env';
import { createAiClient, type AiClient } from './integrations/ai/client';
import { createWhatsAppProvider } from './integrations/whatsapp/factory';
import type { WhatsAppProvider } from './integrations/whatsapp/types';
import { createAuthRepository } from './modules/auth/repository';
import { createAuthService } from './modules/auth/service';
import { registerAuthRoutes } from './modules/auth/routes';
import { createContractsRepository } from './modules/contracts/repository';
import { createContractsService } from './modules/contracts/service';
import { registerContractsRoutes } from './modules/contracts/routes';
import { createDriversRepository } from './modules/drivers/repository';
import { createDriversService } from './modules/drivers/service';
import { registerDriversRoutes } from './modules/drivers/routes';
import { createVehiclesRepository } from './modules/vehicles/repository';
import { createVehiclesService } from './modules/vehicles/service';
import { registerVehiclesRoutes } from './modules/vehicles/routes';
import { createNotificationsRepository } from './modules/notifications/repository';
import { createNotificationsService } from './modules/notifications/service';
import { registerNotificationsRoutes } from './modules/notifications/routes';
import { createWhatsAppRepository } from './modules/whatsapp/repository';
import { createWhatsAppWebhookService } from './modules/whatsapp/service';
import { registerWhatsAppWebhookRoutes } from './modules/whatsapp/routes';
import { registerAiRoutes } from './routes/ai';
import { healthRoutes } from './routes/health';
import { registerWhatsAppRoutes } from './routes/whatsapp';
import { createDatabase } from '@konze/database';

export const API_PREFIX = '/api/v1';

export interface AppDependencies {
  readonly ai: AiClient;
  readonly whatsapp: WhatsAppProvider;
}

function resolveDependencies(deps: Partial<AppDependencies>): AppDependencies {
  if (deps.ai && deps.whatsapp) {
    return { ai: deps.ai, whatsapp: deps.whatsapp };
  }
  const env = loadApiEnv();
  return {
    ai: deps.ai ?? createAiClient({ baseUrl: env.AI_SERVICE_URL }),
    whatsapp: deps.whatsapp ?? createWhatsAppProvider(env),
  };
}

/** Monta a aplicação sem abrir porta, permitindo testes com app.inject(). */
export function buildApp(
  options: FastifyServerOptions = {},
  partialDeps: Partial<AppDependencies> = {},
): FastifyInstance {
  const app = Fastify(options);
  const deps = resolveDependencies(partialDeps);

  app.register(healthRoutes, { prefix: API_PREFIX });
  app.register(
    async (instance) => {
      registerAiRoutes(instance, deps.ai);
      registerWhatsAppRoutes(instance, deps.whatsapp);
      const env = loadApiEnv();
      if (env.DATABASE_URL) {
        const db = createDatabase(env.DATABASE_URL).db;
        const vehiclesRepository = createVehiclesRepository(db);
        const driversRepository = createDriversRepository(db);
        registerVehiclesRoutes(instance, createVehiclesService({ repository: vehiclesRepository }));
        registerDriversRoutes(instance, createDriversService({ repository: driversRepository }));
        registerContractsRoutes(
          instance,
          createContractsService({
            repository: createContractsRepository(db),
            vehicleRepository: vehiclesRepository,
            driverRepository: driversRepository,
          }),
        );
        const notificationsRepository = createNotificationsRepository(db);
        registerNotificationsRoutes(
          instance,
          createNotificationsService({
            repository: notificationsRepository,
            sendText: (to, text) => deps.whatsapp.sendText(to, text),
          }),
        );
        const whatsappRepository = createWhatsAppRepository(db);
        registerWhatsAppWebhookRoutes(instance, createWhatsAppWebhookService(whatsappRepository));
      } else {
        instance.log.warn(
          'Módulos de cadastro (veículos, motoristas, contratos) desabilitados: configure DATABASE_URL.',
        );
      }
      if (env.DATABASE_URL && env.AUTH_SECRET) {
        registerAuthRoutes(
          instance,
          createAuthService({
            repository: createAuthRepository(createDatabase(env.DATABASE_URL).db),
            secret: env.AUTH_SECRET,
            ttlMinutes: env.SESSION_TTL_MINUTES,
          }),
        );
      } else {
        instance.log.warn(
          'Módulo de autenticação desabilitado: configure DATABASE_URL e AUTH_SECRET (32+ caracteres).',
        );
      }
    },
    { prefix: API_PREFIX },
  );
  app.addHook('onClose', async () => {
    await deps.whatsapp.stop();
  });
  return app;
}
