import { loadApiEnv } from '../../config/env';
import { loadRootEnv } from '../../config/load-env';
import { createWppConnectProvider } from './wppconnect-provider';

/**
 * Pareia um número dedicado via QR Code no terminal e grava a sessão em disco.
 * Uso: `npm run whatsapp:login` com WHATSAPP_PROVIDER=wppconnect no .env.
 */
async function main(): Promise<void> {
  loadRootEnv();
  const env = loadApiEnv();
  if (env.WHATSAPP_PROVIDER !== 'wppconnect') {
    console.error('Defina WHATSAPP_PROVIDER=wppconnect no .env para parear a sessão.');
    process.exitCode = 1;
    return;
  }

  const provider = createWppConnectProvider({
    session: env.WPPCONNECT_SESSION,
    folder: env.WPPCONNECT_FOLDER,
    headless: env.WPPCONNECT_HEADLESS,
    chromePath: env.WPPCONNECT_CHROME_PATH,
    onQr: (asciiQr) => {
      console.log('\nEscaneie o QR Code em WhatsApp → Aparelhos conectados:\n');
      console.log(asciiQr);
    },
  });

  console.log(`Abrindo sessão "${env.WPPCONNECT_SESSION}" (pasta ${env.WPPCONNECT_FOLDER})...`);
  await provider.start();
  console.log('Sessão conectada. Tokens salvos; encerrando o navegador de pareamento.');
  await provider.stop();
}

main().catch((error: unknown) => {
  console.error('Falha no pareamento do WhatsApp:', error);
  process.exitCode = 1;
});
