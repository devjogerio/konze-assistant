import type { ApiEnv } from '../../config/env';

import { createCloudApiProvider } from './cloud-api-provider';
import type { WhatsAppProvider } from './types';
import { createWppConnectProvider } from './wppconnect-provider';

/** Escolhe o provedor conforme WHATSAPP_PROVIDER (cloud_api por padrão). */
export function createWhatsAppProvider(env: ApiEnv): WhatsAppProvider {
  if (env.WHATSAPP_PROVIDER === 'wppconnect') {
    return createWppConnectProvider({
      session: env.WPPCONNECT_SESSION,
      folder: env.WPPCONNECT_FOLDER,
      headless: env.WPPCONNECT_HEADLESS,
      chromePath: env.WPPCONNECT_CHROME_PATH,
    });
  }
  return createCloudApiProvider({
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    apiVersion: env.WHATSAPP_API_VERSION,
  });
}
