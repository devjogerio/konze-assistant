import { z } from 'zod';

/** Provedores plugáveis: a Cloud API oficial é o alvo de produção; WPPConnect é experimental. */
export const WHATSAPP_PROVIDERS = ['cloud_api', 'wppconnect'] as const;
export const whatsAppProviderSchema = z.enum(WHATSAPP_PROVIDERS);

export const WHATSAPP_STATES = [
  'disconnected',
  'connecting',
  'qr_pending',
  'connected',
  'error',
] as const;
export const whatsAppStateSchema = z.enum(WHATSAPP_STATES);

/** Status público do provedor ativo. `qr` só é preenchido quando aguarda pareamento. */
export const whatsAppStatusSchema = z.object({
  provider: whatsAppProviderSchema,
  state: whatsAppStateSchema,
  detail: z.string().nullable(),
  session: z.string().nullable(),
  qr: z.string().nullable(),
});

export type WhatsAppProviderName = z.infer<typeof whatsAppProviderSchema>;
export type WhatsAppState = z.infer<typeof whatsAppStateSchema>;
export type WhatsAppStatus = z.infer<typeof whatsAppStatusSchema>;
