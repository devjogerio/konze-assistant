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

/** Canal da outbox. Hoje apenas WhatsApp; preparada para ampliar. */
export const outboxChannelSchema = z.enum(['whatsapp']);
export type OutboxChannel = z.infer<typeof outboxChannelSchema>;

/** Estado de uma notificação na outbox. */
export const notificationStatusSchema = z.enum([
  'pending',
  'queued',
  'sent',
  'failed',
  'cancelled',
]);
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;

/** Direção de uma mensagem. */
export const messageDirectionSchema = z.enum(['inbound', 'outbound']);
export type MessageDirection = z.infer<typeof messageDirectionSchema>;

/** Entrada para criar uma notificação na outbox. */
export const insertOutboxNotificationSchema = z.object({
  channel: outboxChannelSchema.default('whatsapp'),
  recipientPhoneE164: z.string().min(1),
  templateKey: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).default({}),
  scheduledFor: z.string().datetime(),
  idempotencyKey: z.string().min(1),
});

export type InsertOutboxNotificationInput = z.infer<typeof insertOutboxNotificationSchema>;

/** Notificação da outbox exposta às camadas de interface. */
export const outboxNotificationSchema = insertOutboxNotificationSchema.extend({
  id: z.string().uuid(),
  status: notificationStatusSchema.default('pending'),
  attempts: z.number().int().nonnegative().default(0),
  lastError: z.string().nullable().default(null),
  sentAt: z.string().datetime().nullable().default(null),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type OutboxNotification = z.infer<typeof outboxNotificationSchema>;

/** Entrada para criar uma mensagem trocada pelo WhatsApp. */
export const insertMessageSchema = z.object({
  conversationId: z.string().uuid(),
  waMessageId: z.string().nullable().default(null),
  direction: messageDirectionSchema,
  messageType: z.string().default('text'),
  body: z.string().nullable().default(null),
  payload: z.record(z.string(), z.unknown()).default({}),
  sentAt: z.string().datetime().nullable().default(null),
});

export type InsertMessageInput = z.infer<typeof insertMessageSchema>;

/** Mensagem trocada pelo WhatsApp. */
export const messageSchema = insertMessageSchema.extend({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
});

export type Message = z.infer<typeof messageSchema>;

/** Entrada para criar uma conversa do WhatsApp. */
export const insertConversationSchema = z.object({
  phoneE164: z.string().min(1),
  driverId: z.string().uuid().nullable().default(null),
});

export type InsertConversationInput = z.infer<typeof insertConversationSchema>;

/** Conversa do WhatsApp vinculada a um telefone e, opcionalmente, a um motorista. */
export const conversationSchema = insertConversationSchema.extend({
  id: z.string().uuid(),
  lastMessageAt: z.string().datetime().nullable().default(null),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Conversation = z.infer<typeof conversationSchema>;

/** Status de um template de mensagem da Cloud API. */
export const templateStatusSchema = z.enum([
  'approved',
  'pending',
  'rejected',
  'paused',
  'deleted',
]);
export type TemplateStatus = z.infer<typeof templateStatusSchema>;

/** Componente de um template (header, body, footer, buttons). */
export const templateComponentSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
  example: z.record(z.string(), z.unknown()).optional(),
});

export type TemplateComponent = z.infer<typeof templateComponentSchema>;

/** Entrada para registrar um template da Cloud API. */
export const insertWhatsAppTemplateSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  language: z.string().min(1).default('pt_BR'),
  components: z.array(templateComponentSchema).default([]),
});

export type InsertWhatsAppTemplateInput = z.infer<typeof insertWhatsAppTemplateSchema>;

/** Template de mensagem da Cloud API exposto às camadas de interface. */
export const whatsAppTemplateSchema = insertWhatsAppTemplateSchema.extend({
  id: z.string().uuid(),
  status: templateStatusSchema.default('pending'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type WhatsAppTemplate = z.infer<typeof whatsAppTemplateSchema>;

/** Código de erro classificado da Cloud API. */
export const whatsAppErrorCodeSchema = z.enum([
  'authentication_error',
  'rate_limit',
  'phone_invalid',
  'template_not_found',
  'server_error',
  'unknown',
]);
export type WhatsAppErrorCode = z.infer<typeof whatsAppErrorCodeSchema>;

/** Erro da Cloud API com classificação para decidir retry. */
export const whatsAppErrorSchema = z.object({
  code: whatsAppErrorCodeSchema,
  message: z.string().min(1),
  retryable: z.boolean().default(false),
  statusCode: z.number().int().min(100).max(599),
});

export type WhatsAppError = z.infer<typeof whatsAppErrorSchema>;

/** Resultado da verificação de conexão com a Cloud API. */
export const whatsAppConnectionSchema = z.object({
  provider: z.literal('cloud_api'),
  connected: z.boolean(),
  detail: z.string().nullable(),
  lastCheckedAt: z.string().datetime(),
});

export type WhatsAppConnection = z.infer<typeof whatsAppConnectionSchema>;
