import { buildApp } from './app';
import { loadApiEnv } from './config/env';
import { loadRootEnv } from './config/load-env';
import { createAiClient } from './integrations/ai/client';
import { createWhatsAppProvider } from './integrations/whatsapp/factory';

async function main(): Promise<void> {
  loadRootEnv();
  const env = loadApiEnv();
  const app = buildApp(
    { logger: { level: env.LOG_LEVEL } },
    {
      ai: createAiClient({ baseUrl: env.AI_SERVICE_URL }),
      whatsapp: createWhatsAppProvider(env),
    },
  );

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    app.log.info({ signal }, 'Encerrando API');
    await app.close();
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
}

main().catch((error: unknown) => {
  console.error('Falha ao iniciar a API:', error);
  process.exit(1);
});
