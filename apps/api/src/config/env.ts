import { z } from 'zod';

/** Strings vazias no .env (ex.: `AI_SERVICE_URL=`) são tratadas como ausentes. */
const emptyToUndefined = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const booleanFromEnv = (defaultValue: boolean) =>
  z.preprocess((value) => {
    if (value === undefined || value === '') {
      return defaultValue;
    }
    if (typeof value === 'string') {
      return value.trim().toLowerCase() === 'true';
    }
    return value;
  }, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  AI_SERVICE_URL: optionalUrl,
  WHATSAPP_PROVIDER: z.enum(['cloud_api', 'wppconnect']).default('cloud_api'),
  WPPCONNECT_SESSION: z.string().min(1).default('konze'),
  WPPCONNECT_FOLDER: z.string().min(1).default('storage/wppconnect'),
  WPPCONNECT_HEADLESS: booleanFromEnv(true),
  WPPCONNECT_CHROME_PATH: optionalString,
  WHATSAPP_PHONE_NUMBER_ID: optionalString,
  WHATSAPP_ACCESS_TOKEN: optionalString,
  // .env antigos podem trazer a chave vazia; nesse caso vale o default.
  WHATSAPP_API_VERSION: z.preprocess(emptyToUndefined, z.string().min(1).default('v21.0')),
  /** Token usado pela Meta no desafio de verificação do webhook (GET). */
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: optionalString,
  /** Segredo da Meta para validar X-Hub-Signature-256 nos webhooks (POST). */
  WHATSAPP_APP_SECRET: optionalString,
  DATABASE_URL: optionalString,
  /** Segredo para assinar tokens de sessão; obrigatório com 32+ caracteres quando o módulo auth é usado. */
  AUTH_SECRET: optionalString,
  /** TTL do cookie de sessão em minutos. */
  SESSION_TTL_MINUTES: z.coerce.number().int().min(1).max(525_600).default(480),
});

export type ApiEnv = z.infer<typeof envSchema>;

/** Valida o ambiente na inicialização para falhar cedo em caso de configuração inválida. */
export function loadApiEnv(source: NodeJS.ProcessEnv = process.env): ApiEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Configuração inválida da API: ${issues}`);
  }
  return parsed.data;
}
