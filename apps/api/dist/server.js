var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// apps/api/src/app.ts
import Fastify from "fastify";

// apps/api/src/config/env.ts
import { z } from "zod";
var emptyToUndefined = (value) => typeof value === "string" && value.trim() === "" ? void 0 : value;
var optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
var optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
var booleanFromEnv = (defaultValue) => z.preprocess((value) => {
  if (value === void 0 || value === "") {
    return defaultValue;
  }
  if (typeof value === "string") {
    return value.trim().toLowerCase() === "true";
  }
  return value;
}, z.boolean());
var envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_HOST: z.string().min(1).default("0.0.0.0"),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  AI_SERVICE_URL: optionalUrl,
  WHATSAPP_PROVIDER: z.enum(["cloud_api", "wppconnect"]).default("cloud_api"),
  WPPCONNECT_SESSION: z.string().min(1).default("konze"),
  WPPCONNECT_FOLDER: z.string().min(1).default("storage/wppconnect"),
  WPPCONNECT_HEADLESS: booleanFromEnv(true),
  WPPCONNECT_CHROME_PATH: optionalString,
  WHATSAPP_PHONE_NUMBER_ID: optionalString,
  WHATSAPP_ACCESS_TOKEN: optionalString,
  // .env antigos podem trazer a chave vazia; nesse caso vale o default.
  WHATSAPP_API_VERSION: z.preprocess(emptyToUndefined, z.string().min(1).default("v21.0")),
  DATABASE_URL: optionalString,
  /** Segredo para assinar tokens de sessão; obrigatório com 32+ caracteres quando o módulo auth é usado. */
  AUTH_SECRET: optionalString,
  /** TTL do cookie de sessão em minutos. */
  SESSION_TTL_MINUTES: z.coerce.number().int().min(1).max(525600).default(480)
});
function loadApiEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Configura\xE7\xE3o inv\xE1lida da API: ${issues}`);
  }
  return parsed.data;
}

// packages/contracts/src/ai.ts
import { z as z2 } from "zod";
var AI_SERVICE_NAME = "konze-ai";
var aiHealthSchema = z2.object({
  status: z2.literal("ok"),
  service: z2.literal(AI_SERVICE_NAME),
  version: z2.string().min(1)
});
var aiServiceStatusSchema = z2.object({
  status: z2.enum(["online", "offline"]),
  configured: z2.boolean(),
  service: z2.string().nullable(),
  version: z2.string().nullable(),
  detail: z2.string().nullable()
});
var assistantQuestionSchema = z2.object({
  question: z2.string().trim().min(2).max(1e3)
});
var assistantAnswerSchema = z2.object({
  answer: z2.string(),
  matched_id: z2.string().nullable(),
  source: z2.string().nullable(),
  confidence: z2.number().min(0).max(1),
  handoff: z2.boolean(),
  suggestions: z2.array(z2.string())
});

// packages/contracts/src/auth.ts
import { z as z3 } from "zod";
var userRoleSchema = z3.enum(["admin", "manager", "operator", "finance"]);
var registerUserSchema = z3.object({
  name: z3.string().trim().min(2).max(100),
  email: z3.string().trim().email().toLowerCase(),
  password: z3.string().min(12).max(128),
  role: userRoleSchema.optional()
});
var loginUserSchema = z3.object({
  email: z3.string().trim().email().toLowerCase(),
  password: z3.string().min(1)
});
var userSchema = z3.object({
  id: z3.string().uuid(),
  name: z3.string(),
  email: z3.string().email(),
  role: userRoleSchema,
  isActive: z3.boolean(),
  createdAt: z3.string().datetime()
});
var authSessionSchema = z3.object({
  user: userSchema,
  sessionStarted: z3.boolean()
});
var authErrorCodeSchema = z3.enum([
  "VALIDATION_ERROR",
  "USER_ALREADY_EXISTS",
  "USER_NOT_FOUND",
  "INVALID_CREDENTIALS",
  "USER_INACTIVE",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "AUTH_NOT_CONFIGURED",
  "SERVER_ERROR"
]);
var authErrorSchema = z3.object({
  code: authErrorCodeSchema,
  message: z3.string().min(1),
  requestId: z3.string().optional()
});

// packages/contracts/src/error.ts
import { z as z4 } from "zod";
var apiErrorSchema = z4.object({
  code: z4.string().min(1),
  message: z4.string().min(1),
  requestId: z4.string().optional(),
  details: z4.unknown().optional()
});

// packages/contracts/src/health.ts
import { z as z5 } from "zod";
var API_SERVICE_NAME = "konze-api";
var healthResponseSchema = z5.object({
  status: z5.literal("ok"),
  service: z5.literal(API_SERVICE_NAME),
  version: z5.string().min(1),
  timestamp: z5.string().min(1)
});

// packages/core/src/domain/contract-rules.ts
var PROPOSAL_RENTAL_RULES = {
  weeklyRentCents: 115e3,
  weeklyDueWeekday: 6,
  securityDepositInstallments: 9,
  securityDepositInstallmentCents: 15e3,
  mileageAllowanceKm: 1800,
  excessMileageCentsPerKm: 88,
  loyaltyRequiredOnTimeWeeks: 25,
  freeWeekNumber: 26,
  chargerReplacementCents: 15e4
};

// packages/core/src/domain/money.ts
var brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

// packages/core/src/domain/password.ts
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
var SALT_BYTES = 16;
var KEY_BYTES = 64;
var COST = 16384;
var VERSION = "v1";
var MIN_PASSWORD_LENGTH = 12;
function isStrongPassword(password) {
  return password.length >= MIN_PASSWORD_LENGTH;
}
async function hashPassword(password) {
  if (!isStrongPassword(password)) {
    throw new Error("Senha n\xE3o atende ao comprimento m\xEDnimo de 12 caracteres.");
  }
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_BYTES, { N: COST, maxmem: 64 * 1024 * 1024 });
  return `${VERSION}:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}
async function verifyPassword(password, stored) {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== VERSION) {
    return false;
  }
  const [, saltB64, hashB64] = parts;
  if (!saltB64 || !hashB64) {
    return false;
  }
  try {
    const salt = Buffer.from(saltB64, "base64url");
    const expected = Buffer.from(hashB64, "base64url");
    const derived = scryptSync(password, salt, KEY_BYTES, { N: COST, maxmem: 64 * 1024 * 1024 });
    if (derived.length !== expected.length) {
      return false;
    }
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
var UNSET_PASSWORD_HASH = "!unset";
function isPasswordUnset(stored) {
  return stored === UNSET_PASSWORD_HASH || stored === "";
}

// packages/core/src/domain/plans.ts
var PLAN_CODES = ["essential", "fleet_complete", "web_complete"];
var ESSENTIAL_CAPABILITIES = [
  "weekly_billing",
  "security_deposit",
  "panel_photo_mileage",
  "loyalty_26th_week",
  "contract_faq"
];
var FLEET_CAPABILITIES = [
  ...ESSENTIAL_CAPABILITIES,
  "group_management",
  "pix_receipt_ocr",
  "claim_protocol_universo",
  "fines_control",
  "maintenance_alerts"
];
var WEB_CAPABILITIES = [
  ...FLEET_CAPABILITIES,
  "web_panel",
  "reports_and_profit_per_vehicle",
  "official_whatsapp_business"
];

// packages/core/src/domain/session.ts
import { createHmac, timingSafeEqual as timingSafeEqual2 } from "crypto";
function base64UrlEncode(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  return Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64UrlDecode(text7) {
  let normalized = text7.replace(/-/g, "+").replace(/_/g, "/");
  while (normalized.length % 4 !== 0) {
    normalized += "=";
  }
  return Buffer.from(normalized, "base64");
}
function signSession(payload, secret, ttlMinutes) {
  const now = Math.floor(Date.now() / 1e3);
  const full = { ...payload, iat: now, exp: now + ttlMinutes * 60 };
  const header = base64UrlEncode(Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = base64UrlEncode(Buffer.from(JSON.stringify(full)));
  const signature = base64UrlEncode(
    createHmac("sha256", secret).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${signature}`;
}
function verifySession(token, secret) {
  const [headerB64, bodyB64, signatureB64] = token.split(".");
  if (!headerB64 || !bodyB64 || !signatureB64) {
    return null;
  }
  try {
    const expected = base64UrlEncode(
      createHmac("sha256", secret).update(`${headerB64}.${bodyB64}`).digest()
    );
    const actual = Buffer.from(signatureB64, "base64url");
    const expectedBuf = Buffer.from(expected, "base64url");
    if (actual.length !== expectedBuf.length || !timingSafeEqual2(actual, expectedBuf)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(bodyB64).toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1e3)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// packages/contracts/src/plans.ts
import { z as z6 } from "zod";
var planCodeSchema = z6.enum(PLAN_CODES);
var paginationQuerySchema = z6.object({
  page: z6.coerce.number().int().min(1).default(1),
  pageSize: z6.coerce.number().int().min(1).max(100).default(20)
});

// packages/contracts/src/whatsapp.ts
import { z as z7 } from "zod";
var WHATSAPP_PROVIDERS = ["cloud_api", "wppconnect"];
var whatsAppProviderSchema = z7.enum(WHATSAPP_PROVIDERS);
var WHATSAPP_STATES = [
  "disconnected",
  "connecting",
  "qr_pending",
  "connected",
  "error"
];
var whatsAppStateSchema = z7.enum(WHATSAPP_STATES);
var whatsAppStatusSchema = z7.object({
  provider: whatsAppProviderSchema,
  state: whatsAppStateSchema,
  detail: z7.string().nullable(),
  session: z7.string().nullable(),
  qr: z7.string().nullable()
});

// apps/api/src/integrations/ai/client.ts
var AiUnavailableError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "AiUnavailableError";
  }
};
var DEFAULT_TIMEOUT_MS = 4e3;
function createAiClient(options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl?.replace(/\/$/, "");
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const offline = (detail) => ({
    status: "offline",
    configured: Boolean(baseUrl),
    service: null,
    version: null,
    detail
  });
  async function request(path, init) {
    if (!baseUrl) {
      throw new AiUnavailableError("AI_SERVICE_URL n\xE3o configurada.");
    }
    const response = await fetchImpl(`${baseUrl}${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...init?.headers },
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!response.ok) {
      throw new AiUnavailableError(`Servi\xE7o Python respondeu HTTP ${response.status}.`);
    }
    return response.json();
  }
  return {
    configured: Boolean(baseUrl),
    async status() {
      if (!baseUrl) {
        return offline("AI_SERVICE_URL n\xE3o configurada.");
      }
      try {
        const health = aiHealthSchema.parse(await request("/health"));
        return {
          status: "online",
          configured: true,
          service: health.service,
          version: health.version,
          detail: null
        };
      } catch (error) {
        return offline(error instanceof Error ? error.message : "Falha ao consultar o servi\xE7o.");
      }
    },
    async ask(question) {
      try {
        const payload = await request("/v1/assistant/answer", {
          method: "POST",
          body: JSON.stringify({ question })
        });
        return assistantAnswerSchema.parse(payload);
      } catch (error) {
        if (error instanceof AiUnavailableError) {
          throw error;
        }
        throw new AiUnavailableError(
          error instanceof Error ? error.message : "Falha ao consultar o atendimento."
        );
      }
    }
  };
}

// apps/api/src/integrations/whatsapp/types.ts
var InvalidPhoneError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "InvalidPhoneError";
  }
};
var WhatsAppNotConfiguredError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "WhatsAppNotConfiguredError";
  }
};

// apps/api/src/integrations/whatsapp/phone.ts
var NON_DIGITS = /\D/g;
function normalizePhone(raw) {
  const trimmed = raw.trim();
  const digits = trimmed.replace(NON_DIGITS, "");
  if (trimmed.startsWith("+")) {
    if (digits.length >= 8 && digits.length <= 15) {
      return digits;
    }
    throw new InvalidPhoneError("Telefone E.164 inv\xE1lido.");
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  if (digits.length >= 12 && digits.length <= 15) {
    return digits;
  }
  throw new InvalidPhoneError("Telefone inv\xE1lido: informe DDD + n\xFAmero ou E.164 com pa\xEDs.");
}
function toWhatsAppChatId(raw) {
  return `${normalizePhone(raw)}@c.us`;
}

// apps/api/src/integrations/whatsapp/cloud-api-provider.ts
function createCloudApiProvider(options) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const apiVersion = options.apiVersion ?? "v21.0";
  const configured = Boolean(options.phoneNumberId && options.accessToken);
  const status = () => ({
    provider: "cloud_api",
    state: configured ? "connecting" : "disconnected",
    detail: configured ? "Credenciais presentes; verifica\xE7\xE3o ativa de conex\xE3o entra na Fase 1." : "Credenciais da Cloud API n\xE3o configuradas.",
    session: null,
    qr: null
  });
  return {
    name: "cloud_api",
    status,
    async start() {
    },
    async sendText(toPhone, text7) {
      if (!configured) {
        throw new WhatsAppNotConfiguredError(
          "Cloud API sem WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN."
        );
      }
      const body = text7.trim();
      if (!body) {
        throw new Error("Mensagem vazia.");
      }
      const response = await fetchImpl(
        `https://graph.facebook.com/${apiVersion}/${options.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${options.accessToken}`,
            "content-type": "application/json"
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: normalizePhone(toPhone),
            type: "text",
            text: { body, preview_url: false }
          })
        }
      );
      if (!response.ok) {
        throw new Error(`Cloud API respondeu HTTP ${response.status}.`);
      }
    },
    async stop() {
    }
  };
}

// apps/api/src/integrations/whatsapp/wppconnect-provider.ts
import { resolve } from "path";
function mapWppStatus(statusSession) {
  const status = statusSession.toLowerCase();
  if (["islogged", "isonline", "inchat"].includes(status)) {
    return { state: "connected", detail: "Sess\xE3o conectada." };
  }
  if (status === "qrreadsuccess") {
    return { state: "connecting", detail: "QR Code lido; concluindo login." };
  }
  if (status === "qrreaderror") {
    return { state: "error", detail: "Falha ao ler o QR Code." };
  }
  if (status === "notlogged" || status === "waitinglogin" || status.startsWith("qrreadattempt")) {
    return { state: "qr_pending", detail: "Aguardando leitura do QR Code." };
  }
  if (["browserclose", "serverclose", "disconnectedmobile", "desconnectedmobile"].includes(status)) {
    return { state: "disconnected", detail: `Conex\xE3o encerrada (${statusSession}).` };
  }
  if (status === "qrtimeout") {
    return { state: "disconnected", detail: "QR Code expirou; gere um novo pareamento." };
  }
  return { state: "connecting", detail: `Status: ${statusSession}` };
}
async function loadCreateFactory() {
  const imported = await import("@wppconnect-team/wppconnect");
  const factory = imported.create ?? imported.default?.create;
  if (!factory) {
    throw new WhatsAppNotConfiguredError("Pacote @wppconnect-team/wppconnect sem create().");
  }
  return factory;
}
function toQrDataUrl(base64Qr, fullQr) {
  if (fullQr) {
    return fullQr;
  }
  if (!base64Qr) {
    return null;
  }
  return base64Qr.startsWith("data:") ? base64Qr : `data:image/png;base64,${base64Qr}`;
}
function createWppConnectProvider(options) {
  let client = null;
  let starting = null;
  let state = "disconnected";
  let detail = "Sess\xE3o n\xE3o iniciada.";
  let qr = null;
  const status = () => ({
    provider: "wppconnect",
    state,
    detail,
    session: options.session,
    qr: state === "qr_pending" ? qr : null
  });
  async function start() {
    if (state === "connected" && client) {
      return;
    }
    if (starting) {
      return starting;
    }
    state = "connecting";
    detail = "Iniciando sess\xE3o do WhatsApp...";
    qr = null;
    starting = (async () => {
      try {
        const createFactory = options.createFactory ?? await loadCreateFactory();
        client = await createFactory({
          session: options.session,
          headless: options.headless,
          useChrome: Boolean(options.chromePath),
          waitForLogin: true,
          logQR: false,
          updatesLog: false,
          autoClose: 0,
          folderNameToken: resolve(options.folder),
          catchQR: (base64Qr, asciiQr, _attempt, fullQr) => {
            qr = toQrDataUrl(base64Qr, fullQr);
            state = "qr_pending";
            detail = "Aguardando leitura do QR Code no WhatsApp.";
            options.onQr?.(asciiQr ?? "");
          },
          statusFind: (statusSession) => {
            const mapped = mapWppStatus(statusSession);
            state = mapped.state;
            detail = mapped.detail;
            if (mapped.state !== "qr_pending") {
              qr = null;
            }
          },
          puppeteerOptions: options.chromePath ? { executablePath: options.chromePath } : {}
        });
        state = "connected";
        detail = "Sess\xE3o conectada.";
        qr = null;
      } catch (error) {
        state = "error";
        qr = null;
        detail = error instanceof Error ? error.message : "Falha ao iniciar a sess\xE3o.";
        throw error;
      } finally {
        starting = null;
      }
    })();
    return starting;
  }
  return {
    name: "wppconnect",
    status,
    start,
    async sendText(toPhone, text7) {
      const chatId = toWhatsAppChatId(toPhone);
      const body = text7.trim();
      if (!body) {
        throw new Error("Mensagem vazia.");
      }
      await start();
      if (!client) {
        throw new WhatsAppNotConfiguredError("Sess\xE3o do WhatsApp n\xE3o iniciada.");
      }
      await client.sendText(chatId, body);
    },
    async stop() {
      const current = client;
      client = null;
      if (current) {
        try {
          await current.close();
        } catch {
        }
      }
      state = "disconnected";
      detail = "Sess\xE3o encerrada.";
      qr = null;
    }
  };
}

// apps/api/src/integrations/whatsapp/factory.ts
function createWhatsAppProvider(env) {
  if (env.WHATSAPP_PROVIDER === "wppconnect") {
    return createWppConnectProvider({
      session: env.WPPCONNECT_SESSION,
      folder: env.WPPCONNECT_FOLDER,
      headless: env.WPPCONNECT_HEADLESS,
      chromePath: env.WPPCONNECT_CHROME_PATH
    });
  }
  return createCloudApiProvider({
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    apiVersion: env.WHATSAPP_API_VERSION
  });
}

// apps/api/src/modules/auth/repository.ts
import { count, eq } from "drizzle-orm";

// packages/database/src/client.ts
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

// packages/database/src/schema/index.ts
var schema_exports = {};
__export(schema_exports, {
  auditLogs: () => auditLogs,
  chargerEventTypeEnum: () => chargerEventTypeEnum,
  chargerEvents: () => chargerEvents,
  claimStatusEnum: () => claimStatusEnum,
  claims: () => claims,
  contractStatusEnum: () => contractStatusEnum,
  conversations: () => conversations,
  documentKindEnum: () => documentKindEnum,
  documentSourceEnum: () => documentSourceEnum,
  documentStatusEnum: () => documentStatusEnum,
  documents: () => documents,
  drivers: () => drivers,
  fineStatusEnum: () => fineStatusEnum,
  fines: () => fines,
  invoiceStatusEnum: () => invoiceStatusEnum,
  loyaltyWeekStatusEnum: () => loyaltyWeekStatusEnum,
  loyaltyWeeks: () => loyaltyWeeks,
  maintenanceAlertStatusEnum: () => maintenanceAlertStatusEnum,
  maintenanceAlerts: () => maintenanceAlerts,
  messageDirectionEnum: () => messageDirectionEnum,
  messages: () => messages,
  mileageReadingStatusEnum: () => mileageReadingStatusEnum,
  mileageReadings: () => mileageReadings,
  notificationOutbox: () => notificationOutbox,
  notificationStatusEnum: () => notificationStatusEnum,
  outboxChannelEnum: () => outboxChannelEnum,
  paymentStatusEnum: () => paymentStatusEnum,
  payments: () => payments,
  rentalContracts: () => rentalContracts,
  securityDepositInstallments: () => securityDepositInstallments,
  userRoleEnum: () => userRoleEnum,
  users: () => users,
  vehicleStatusEnum: () => vehicleStatusEnum,
  vehicles: () => vehicles,
  weeklyInvoices: () => weeklyInvoices
});

// packages/database/src/schema/billing.ts
import {
  boolean as boolean3,
  date as date2,
  index as index5,
  integer as integer4,
  pgTable as pgTable5,
  smallint as smallint2,
  text as text5,
  timestamp as timestamp5,
  uniqueIndex as uniqueIndex5,
  uuid as uuid5
} from "drizzle-orm/pg-core";

// packages/database/src/schema/documents.ts
import {
  index as index3,
  integer as integer3,
  jsonb as jsonb2,
  pgTable as pgTable3,
  text as text3,
  timestamp as timestamp3,
  uniqueIndex as uniqueIndex3,
  uuid as uuid3
} from "drizzle-orm/pg-core";

// packages/database/src/schema/enums.ts
import { pgEnum } from "drizzle-orm/pg-core";
var userRoleEnum = pgEnum("user_role", ["admin", "manager", "operator", "finance"]);
var vehicleStatusEnum = pgEnum("vehicle_status", [
  "active",
  "inactive",
  "maintenance",
  "returned"
]);
var contractStatusEnum = pgEnum("contract_status", ["active", "ended", "cancelled"]);
var invoiceStatusEnum = pgEnum("invoice_status", [
  "pending",
  "paid",
  "overdue",
  "waived",
  "cancelled"
]);
var paymentStatusEnum = pgEnum("payment_status", [
  "pending_review",
  "confirmed",
  "rejected"
]);
var documentSourceEnum = pgEnum("document_source", ["whatsapp", "web", "api"]);
var documentKindEnum = pgEnum("document_kind", [
  "panel_photo",
  "pix_receipt",
  "delivery_photo",
  "return_photo",
  "claim_photo",
  "gps_location",
  "charger_photo",
  "other"
]);
var documentStatusEnum = pgEnum("document_status", [
  "uploaded",
  "processing",
  "processed",
  "needs_review",
  "approved",
  "rejected"
]);
var messageDirectionEnum = pgEnum("message_direction", ["inbound", "outbound"]);
var outboxChannelEnum = pgEnum("outbox_channel", ["whatsapp"]);
var notificationStatusEnum = pgEnum("notification_status", [
  "pending",
  "queued",
  "sent",
  "failed",
  "cancelled"
]);
var mileageReadingStatusEnum = pgEnum("mileage_reading_status", [
  "pending_review",
  "confirmed",
  "rejected"
]);
var loyaltyWeekStatusEnum = pgEnum("loyalty_week_status", ["on_time", "late", "exempt"]);
var claimStatusEnum = pgEnum("claim_status", [
  "open",
  "awaiting_driver_info",
  "sent_to_insurer",
  "closed"
]);
var chargerEventTypeEnum = pgEnum("charger_event_type", ["delivered", "returned"]);
var fineStatusEnum = pgEnum("fine_status", [
  "open",
  "notified",
  "paid",
  "appealed",
  "closed"
]);
var maintenanceAlertStatusEnum = pgEnum("maintenance_alert_status", [
  "scheduled",
  "notified",
  "done",
  "cancelled"
]);

// packages/database/src/schema/messaging.ts
import {
  index as index2,
  integer as integer2,
  jsonb,
  pgTable as pgTable2,
  text as text2,
  timestamp as timestamp2,
  uniqueIndex as uniqueIndex2,
  uuid as uuid2
} from "drizzle-orm/pg-core";

// packages/database/src/schema/fleet.ts
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
var vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    plate: text("plate").notNull(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    modelYear: integer("model_year"),
    initialOdometerKm: integer("initial_odometer_km").notNull().default(0),
    currentOdometerKm: integer("current_odometer_km").notNull().default(0),
    status: vehicleStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex("vehicles_plate_unique").on(table.plate),
    index("vehicles_status_idx").on(table.status)
  ]
);
var drivers = pgTable(
  "drivers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    phoneE164: text("phone_e164").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex("drivers_phone_unique").on(table.phoneE164)]
);
var rentalContracts = pgTable(
  "rental_contracts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "restrict" }),
    driverId: uuid("driver_id").notNull().references(() => drivers.id, { onDelete: "restrict" }),
    status: contractStatusEnum("status").notNull().default("active"),
    startedAt: date("started_at").notNull(),
    endedAt: date("ended_at"),
    weeklyRentCents: integer("weekly_rent_cents").notNull().default(PROPOSAL_RENTAL_RULES.weeklyRentCents),
    weeklyDueWeekday: smallint("weekly_due_weekday").notNull().default(PROPOSAL_RENTAL_RULES.weeklyDueWeekday),
    securityDepositInstallments: smallint("security_deposit_installments").notNull().default(PROPOSAL_RENTAL_RULES.securityDepositInstallments),
    securityDepositInstallmentCents: integer("security_deposit_installment_cents").notNull().default(PROPOSAL_RENTAL_RULES.securityDepositInstallmentCents),
    mileageAllowanceKm: integer("mileage_allowance_km").notNull().default(PROPOSAL_RENTAL_RULES.mileageAllowanceKm),
    excessMileageCentsPerKm: integer("excess_mileage_cents_per_km").notNull().default(PROPOSAL_RENTAL_RULES.excessMileageCentsPerKm),
    loyaltyRequiredOnTimeWeeks: smallint("loyalty_required_on_time_weeks").notNull().default(PROPOSAL_RENTAL_RULES.loyaltyRequiredOnTimeWeeks),
    freeWeekNumber: smallint("free_week_number").notNull().default(PROPOSAL_RENTAL_RULES.freeWeekNumber),
    chargerReplacementCents: integer("charger_replacement_cents").notNull().default(PROPOSAL_RENTAL_RULES.chargerReplacementCents),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("rental_contracts_vehicle_idx").on(table.vehicleId),
    index("rental_contracts_driver_idx").on(table.driverId),
    index("rental_contracts_status_idx").on(table.status)
  ]
);

// packages/database/src/schema/messaging.ts
var conversations = pgTable2(
  "conversations",
  {
    id: uuid2("id").primaryKey().defaultRandom(),
    phoneE164: text2("phone_e164").notNull(),
    driverId: uuid2("driver_id").references(() => drivers.id, { onDelete: "set null" }),
    lastMessageAt: timestamp2("last_message_at", { withTimezone: true }),
    createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp2("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index2("conversations_phone_idx").on(table.phoneE164),
    index2("conversations_driver_idx").on(table.driverId)
  ]
);
var messages = pgTable2(
  "messages",
  {
    id: uuid2("id").primaryKey().defaultRandom(),
    conversationId: uuid2("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    waMessageId: text2("wa_message_id"),
    direction: messageDirectionEnum("direction").notNull(),
    messageType: text2("message_type").notNull().default("text"),
    body: text2("body"),
    payload: jsonb("payload").$type(),
    sentAt: timestamp2("sent_at", { withTimezone: true }),
    createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex2("messages_wa_message_id_unique").on(table.waMessageId),
    index2("messages_conversation_created_idx").on(table.conversationId, table.createdAt)
  ]
);
var notificationOutbox = pgTable2(
  "notification_outbox",
  {
    id: uuid2("id").primaryKey().defaultRandom(),
    channel: outboxChannelEnum("channel").notNull().default("whatsapp"),
    recipientPhoneE164: text2("recipient_phone_e164").notNull(),
    templateKey: text2("template_key").notNull(),
    payload: jsonb("payload").$type().notNull().default({}),
    scheduledFor: timestamp2("scheduled_for", { withTimezone: true }).notNull(),
    status: notificationStatusEnum("status").notNull().default("pending"),
    attempts: integer2("attempts").notNull().default(0),
    lastError: text2("last_error"),
    idempotencyKey: text2("idempotency_key").notNull(),
    sentAt: timestamp2("sent_at", { withTimezone: true }),
    createdAt: timestamp2("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp2("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex2("notification_outbox_idempotency_unique").on(table.idempotencyKey),
    index2("notification_outbox_due_idx").on(table.status, table.scheduledFor)
  ]
);

// packages/database/src/schema/documents.ts
var documents = pgTable3(
  "documents",
  {
    id: uuid3("id").primaryKey().defaultRandom(),
    kind: documentKindEnum("kind").notNull(),
    status: documentStatusEnum("status").notNull().default("uploaded"),
    source: documentSourceEnum("source").notNull().default("whatsapp"),
    storageKey: text3("storage_key").notNull(),
    mimeType: text3("mime_type").notNull(),
    sizeBytes: integer3("size_bytes"),
    sha256: text3("sha256"),
    sourceMessageId: uuid3("source_message_id").references(() => messages.id, {
      onDelete: "set null"
    }),
    metadata: jsonb2("metadata").$type().notNull().default({}),
    createdAt: timestamp3("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp3("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex3("documents_storage_key_unique").on(table.storageKey),
    index3("documents_source_message_idx").on(table.sourceMessageId),
    index3("documents_kind_status_idx").on(table.kind, table.status)
  ]
);

// packages/database/src/schema/identity.ts
import {
  boolean as boolean2,
  index as index4,
  jsonb as jsonb3,
  pgTable as pgTable4,
  text as text4,
  timestamp as timestamp4,
  uniqueIndex as uniqueIndex4,
  uuid as uuid4
} from "drizzle-orm/pg-core";
var users = pgTable4(
  "users",
  {
    id: uuid4("id").primaryKey().defaultRandom(),
    name: text4("name").notNull(),
    email: text4("email").notNull(),
    phoneE164: text4("phone_e164"),
    role: userRoleEnum("role").notNull().default("operator"),
    isActive: boolean2("is_active").notNull().default(true),
    /** Hash scrypt da senha do painel. Vazio significa "senha não definida" (não autentica por senha). */
    passwordHash: text4("password_hash").notNull().default(""),
    createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp4("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex4("users_email_unique").on(table.email)]
);
var auditLogs = pgTable4(
  "audit_logs",
  {
    id: uuid4("id").primaryKey().defaultRandom(),
    actorUserId: uuid4("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text4("action").notNull(),
    entityType: text4("entity_type").notNull(),
    entityId: text4("entity_id"),
    metadata: jsonb3("metadata").$type().notNull().default({}),
    createdAt: timestamp4("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index4("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index4("audit_logs_created_at_idx").on(table.createdAt)
  ]
);

// packages/database/src/schema/billing.ts
var weeklyInvoices = pgTable5(
  "weekly_invoices",
  {
    id: uuid5("id").primaryKey().defaultRandom(),
    contractId: uuid5("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    weekNumber: integer4("week_number").notNull(),
    dueDate: date2("due_date").notNull(),
    amountCents: integer4("amount_cents").notNull(),
    isFreeWeek: boolean3("is_free_week").notNull().default(false),
    status: invoiceStatusEnum("status").notNull().default("pending"),
    paidAmountCents: integer4("paid_amount_cents"),
    paidAt: timestamp5("paid_at", { withTimezone: true }),
    createdAt: timestamp5("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp5("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex5("weekly_invoices_contract_week_unique").on(table.contractId, table.weekNumber),
    index5("weekly_invoices_status_due_idx").on(table.status, table.dueDate)
  ]
);
var securityDepositInstallments = pgTable5(
  "security_deposit_installments",
  {
    id: uuid5("id").primaryKey().defaultRandom(),
    contractId: uuid5("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    installmentNumber: smallint2("installment_number").notNull(),
    dueDate: date2("due_date").notNull(),
    amountCents: integer4("amount_cents").notNull(),
    status: invoiceStatusEnum("status").notNull().default("pending"),
    paidAt: timestamp5("paid_at", { withTimezone: true }),
    createdAt: timestamp5("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp5("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex5("security_deposit_contract_number_unique").on(
      table.contractId,
      table.installmentNumber
    ),
    index5("security_deposit_status_due_idx").on(table.status, table.dueDate)
  ]
);
var payments = pgTable5(
  "payments",
  {
    id: uuid5("id").primaryKey().defaultRandom(),
    contractId: uuid5("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    weeklyInvoiceId: uuid5("weekly_invoice_id").references(() => weeklyInvoices.id, {
      onDelete: "set null"
    }),
    depositInstallmentId: uuid5("deposit_installment_id").references(
      () => securityDepositInstallments.id,
      { onDelete: "set null" }
    ),
    amountCents: integer4("amount_cents").notNull(),
    method: text5("method").notNull().default("pix"),
    status: paymentStatusEnum("status").notNull().default("pending_review"),
    paidAt: timestamp5("paid_at", { withTimezone: true }),
    receiptDocumentId: uuid5("receipt_document_id").references(() => documents.id, {
      onDelete: "set null"
    }),
    confirmedByUserId: uuid5("confirmed_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    confirmedAt: timestamp5("confirmed_at", { withTimezone: true }),
    notes: text5("notes"),
    createdAt: timestamp5("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp5("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index5("payments_contract_idx").on(table.contractId),
    index5("payments_invoice_idx").on(table.weeklyInvoiceId),
    index5("payments_status_idx").on(table.status)
  ]
);

// packages/database/src/schema/operations.ts
import {
  boolean as boolean4,
  date as date3,
  index as index6,
  integer as integer5,
  pgTable as pgTable6,
  smallint as smallint3,
  text as text6,
  timestamp as timestamp6,
  uniqueIndex as uniqueIndex6,
  uuid as uuid6
} from "drizzle-orm/pg-core";
var mileageReadings = pgTable6(
  "mileage_readings",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    contractId: uuid6("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    weeklyInvoiceId: uuid6("weekly_invoice_id").references(() => weeklyInvoices.id, {
      onDelete: "set null"
    }),
    odometerKm: integer5("odometer_km").notNull(),
    batteryPercent: smallint3("battery_percent"),
    capturedAt: timestamp6("captured_at", { withTimezone: true }).notNull(),
    photoDocumentId: uuid6("photo_document_id").references(() => documents.id, {
      onDelete: "set null"
    }),
    ocrConfidencePercent: smallint3("ocr_confidence_percent"),
    status: mileageReadingStatusEnum("status").notNull().default("pending_review"),
    excessKm: integer5("excess_km"),
    excessAmountCents: integer5("excess_amount_cents"),
    reviewedByUserId: uuid6("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    reviewedAt: timestamp6("reviewed_at", { withTimezone: true }),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp6("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex6("mileage_readings_photo_unique").on(table.photoDocumentId),
    index6("mileage_readings_contract_captured_idx").on(table.contractId, table.capturedAt),
    index6("mileage_readings_status_idx").on(table.status)
  ]
);
var loyaltyWeeks = pgTable6(
  "loyalty_weeks",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    contractId: uuid6("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "cascade" }),
    weekNumber: integer5("week_number").notNull(),
    weekStartDate: date3("week_start_date").notNull(),
    status: loyaltyWeekStatusEnum("status").notNull().default("on_time"),
    weeklyInvoiceId: uuid6("weekly_invoice_id").references(() => weeklyInvoices.id, {
      onDelete: "set null"
    }),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex6("loyalty_weeks_contract_week_unique").on(table.contractId, table.weekNumber)
  ]
);
var claims = pgTable6(
  "claims",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    contractId: uuid6("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    openedAt: timestamp6("opened_at", { withTimezone: true }).notNull().defaultNow(),
    status: claimStatusEnum("status").notNull().default("open"),
    requiresGps: boolean4("requires_gps").notNull().default(true),
    requiresPhotos: boolean4("requires_photos").notNull().default(true),
    managerNotifiedAt: timestamp6("manager_notified_at", { withTimezone: true }),
    protocolNumber: text6("protocol_number"),
    notes: text6("notes"),
    createdByUserId: uuid6("created_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp6("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index6("claims_contract_idx").on(table.contractId),
    index6("claims_status_idx").on(table.status)
  ]
);
var chargerEvents = pgTable6(
  "charger_events",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    contractId: uuid6("contract_id").notNull().references(() => rentalContracts.id, { onDelete: "restrict" }),
    type: chargerEventTypeEnum("type").notNull(),
    photoDocumentId: uuid6("photo_document_id").references(() => documents.id, {
      onDelete: "set null"
    }),
    checklistOk: boolean4("checklist_ok").notNull().default(false),
    notes: text6("notes"),
    occurredAt: timestamp6("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    recordedByUserId: uuid6("recorded_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index6("charger_events_contract_idx").on(table.contractId, table.occurredAt)]
);
var fines = pgTable6(
  "fines",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    vehicleId: uuid6("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "restrict" }),
    contractId: uuid6("contract_id").references(() => rentalContracts.id, {
      onDelete: "set null"
    }),
    driverId: uuid6("driver_id").references(() => drivers.id, { onDelete: "set null" }),
    externalId: text6("external_id"),
    description: text6("description").notNull(),
    amountCents: integer5("amount_cents").notNull(),
    dueDate: date3("due_date"),
    status: fineStatusEnum("status").notNull().default("open"),
    notifiedAt: timestamp6("notified_at", { withTimezone: true }),
    paidAt: timestamp6("paid_at", { withTimezone: true }),
    notes: text6("notes"),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp6("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex6("fines_external_id_unique").on(table.externalId),
    index6("fines_vehicle_status_idx").on(table.vehicleId, table.status)
  ]
);
var maintenanceAlerts = pgTable6(
  "maintenance_alerts",
  {
    id: uuid6("id").primaryKey().defaultRandom(),
    vehicleId: uuid6("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "restrict" }),
    title: text6("title").notNull(),
    triggerOdometerKm: integer5("trigger_odometer_km").notNull(),
    status: maintenanceAlertStatusEnum("status").notNull().default("scheduled"),
    notifiedAt: timestamp6("notified_at", { withTimezone: true }),
    completedAt: timestamp6("completed_at", { withTimezone: true }),
    notes: text6("notes"),
    createdAt: timestamp6("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp6("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index6("maintenance_alerts_vehicle_status_idx").on(table.vehicleId, table.status)]
);

// packages/database/src/client.ts
function createDatabase(connectionString) {
  const client = postgres(connectionString, { max: 10 });
  const db = drizzle(client, { schema: schema_exports });
  return {
    db,
    client,
    close: async () => {
      await client.end();
    }
  };
}

// apps/api/src/modules/auth/repository.ts
function createAuthRepository(db) {
  const mapUser = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    passwordHash: row.passwordHash
  });
  return {
    async findUserByEmail(email) {
      const [row] = await db.select().from(schema_exports.users).where(eq(schema_exports.users.email, email)).limit(1);
      return row ? mapUser(row) : null;
    },
    async findUserById(id) {
      const [row] = await db.select().from(schema_exports.users).where(eq(schema_exports.users.id, id)).limit(1);
      return row ? mapUser(row) : null;
    },
    async countUsers() {
      const rows = await db.select({ count: count() }).from(schema_exports.users);
      return Number(rows[0]?.count ?? 0);
    },
    async createUser(input) {
      const [row] = await db.insert(schema_exports.users).values({
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
        isActive: input.isActive ?? true
      }).returning();
      if (!row) {
        throw new Error("N\xE3o foi poss\xEDvel criar o usu\xE1rio.");
      }
      return mapUser(row);
    },
    async insertAuditLog(params) {
      await db.insert(schema_exports.auditLogs).values({
        actorUserId: params.actorUserId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata ?? {}
      });
    }
  };
}

// apps/api/src/modules/auth/service.ts
var MIN_SECRET_LENGTH = 32;
var AuthError = class extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
};
function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}
function createAuthService(deps) {
  const configured = deps.secret.length >= MIN_SECRET_LENGTH;
  function requireConfigured() {
    if (!configured) {
      throw new AuthError(
        "AUTH_NOT_CONFIGURED",
        "Autentica\xE7\xE3o n\xE3o configurada: AUTH_SECRET deve ter pelo menos 32 caracteres."
      );
    }
  }
  async function audit(actorUserId, action, entityType, entityId, metadata) {
    await deps.auditLog?.({ actorUserId, action, entityType, entityId, metadata });
  }
  async function register(input, actorRole) {
    requireConfigured();
    registerUserSchema.parse(input);
    const isFirst = await deps.repository.countUsers() === 0;
    let role = input.role ?? "operator";
    if (isFirst) {
      role = "admin";
    } else if ((role === "admin" || role === "manager") && actorRole !== "admin") {
      role = "operator";
    }
    const existing = await deps.repository.findUserByEmail(input.email);
    if (existing) {
      throw new AuthError("USER_ALREADY_EXISTS", "J\xE1 existe um usu\xE1rio com este e-mail.");
    }
    const passwordHash = await hashPassword(input.password);
    const created = await deps.repository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role
    });
    await audit(null, "auth.user.registered", "user", created.id, { role, isFirst });
    return { user: toPublicUser(created) };
  }
  async function login(input) {
    requireConfigured();
    loginUserSchema.parse(input);
    const user = await deps.repository.findUserByEmail(input.email);
    if (!user) {
      throw new AuthError("INVALID_CREDENTIALS", "E-mail ou senha inv\xE1lidos.");
    }
    if (!user.isActive) {
      throw new AuthError("USER_INACTIVE", "Usu\xE1rio inativo. Procure o administrador do painel.");
    }
    if (isPasswordUnset(user.passwordHash)) {
      throw new AuthError("INVALID_CREDENTIALS", "E-mail ou senha inv\xE1lidos.");
    }
    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new AuthError("INVALID_CREDENTIALS", "E-mail ou senha inv\xE1lidos.");
    }
    const token = signSession(
      { sub: user.id, email: user.email, role: user.role },
      deps.secret,
      deps.ttlMinutes
    );
    await audit(user.id, "auth.session.started", "user", user.id);
    return { user: toPublicUser(user), token };
  }
  async function authenticate(token) {
    requireConfigured();
    const payload = verifySession(token, deps.secret);
    if (!payload) {
      throw new AuthError("UNAUTHENTICATED", "Sess\xE3o inv\xE1lida ou expirada.");
    }
    const user = await deps.repository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new AuthError("UNAUTHENTICATED", "Sess\xE3o inv\xE1lida ou expirada.");
    }
    return toPublicUser(user);
  }
  return { register, login, authenticate };
}

// apps/api/src/modules/auth/routes.ts
var COOKIE_NAME = "konze_session";
var STATUS_BY_CODE = {
  VALIDATION_ERROR: 400,
  USER_ALREADY_EXISTS: 409,
  USER_NOT_FOUND: 404,
  INVALID_CREDENTIALS: 401,
  USER_INACTIVE: 401,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  AUTH_NOT_CONFIGURED: 503,
  SERVER_ERROR: 500
};
function extractSessionToken(cookieHeader) {
  if (!cookieHeader) {
    return null;
  }
  const match = cookieHeader.match(/(?:^|;\s*)konze_session=([^;]*)/);
  return match ? match[1] || null : null;
}
function setSessionCookie(reply, env, token, maxAgeSeconds) {
  const secure = env.NODE_ENV === "production";
  const parts = [
    `${COOKIE_NAME}=${token ?? ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];
  if (secure && token) {
    parts.push("Secure");
  }
  reply.header("Set-Cookie", parts.join("; "));
}
function handleAuthError(reply, request, error) {
  if (error instanceof AuthError) {
    const status = STATUS_BY_CODE[error.code] ?? 500;
    return reply.code(status).send(
      apiErrorSchema.parse({
        code: error.code,
        message: error.message,
        requestId: request.id
      })
    );
  }
  request.log.error(error, "Erro inesperado na autentica\xE7\xE3o.");
  return reply.code(500).send(
    apiErrorSchema.parse({
      code: "SERVER_ERROR",
      message: "Erro interno de autentica\xE7\xE3o.",
      requestId: request.id
    })
  );
}
function registerAuthRoutes(app, service) {
  const env = loadApiEnv();
  const maxAgeSeconds = Math.max(1, Math.floor(Number(env.SESSION_TTL_MINUTES) * 60));
  app.post("/auth/register", async (request, reply) => {
    const parsed = registerUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: "VALIDATION_ERROR",
          message: "Dados de cadastro inv\xE1lidos.",
          requestId: request.id
        })
      );
    }
    try {
      const { user } = await service.register(parsed.data);
      return reply.code(201).send(userSchema.parse(user));
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });
  app.post("/auth/login", async (request, reply) => {
    const parsed = loginUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(
        apiErrorSchema.parse({
          code: "VALIDATION_ERROR",
          message: "Informe e-mail e senha.",
          requestId: request.id
        })
      );
    }
    try {
      const { user, token } = await service.login(parsed.data);
      setSessionCookie(reply, env, token, maxAgeSeconds);
      return reply.code(200).send({ user: userSchema.parse(user), sessionStarted: true });
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });
  app.post("/auth/logout", async (_request, reply) => {
    setSessionCookie(reply, env, null, 0);
    return reply.code(200).send({ ok: true });
  });
  app.get("/auth/me", async (request, reply) => {
    const token = extractSessionToken(request.headers.cookie);
    if (!token) {
      return reply.code(401).send(
        apiErrorSchema.parse({
          code: "UNAUTHENTICATED",
          message: "Sess\xE3o n\xE3o encontrada. Fa\xE7a login novamente.",
          requestId: request.id
        })
      );
    }
    try {
      const user = await service.authenticate(token);
      return reply.code(200).send(userSchema.parse(user));
    } catch (error) {
      return handleAuthError(reply, request, error);
    }
  });
}

// apps/api/src/routes/ai.ts
function registerAiRoutes(app, ai) {
  app.get("/ai/status", async () => ai.status());
  app.post("/ai/assistant/answer", async (request, reply) => {
    const parsed = assistantQuestionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        code: "VALIDATION_ERROR",
        message: "Informe uma pergunta entre 2 e 1000 caracteres."
      });
    }
    try {
      return await ai.ask(parsed.data.question);
    } catch (error) {
      request.log.warn({ err: error }, "Servi\xE7o Python de IA indispon\xEDvel");
      return reply.code(503).send({
        code: "AI_UNAVAILABLE",
        message: "Atendimento autom\xE1tico indispon\xEDvel no momento. Tente novamente em instantes."
      });
    }
  });
}

// apps/api/src/routes/health.ts
var SERVICE_VERSION = "0.1.0";
async function healthRoutes(app) {
  app.get("/health", async () => {
    return healthResponseSchema.parse({
      status: "ok",
      service: API_SERVICE_NAME,
      version: SERVICE_VERSION,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
}

// apps/api/src/routes/whatsapp.ts
function registerWhatsAppRoutes(app, provider) {
  app.get("/whatsapp/status", async () => whatsAppStatusSchema.parse(provider.status()));
  app.post("/whatsapp/session/connect", async (request, reply) => {
    if (provider.name !== "wppconnect") {
      return reply.code(409).send({
        code: "PROVIDER_WITHOUT_SESSION",
        message: "O provedor ativo n\xE3o usa pareamento por QR Code."
      });
    }
    const current = provider.status();
    if (current.state !== "connected" && current.state !== "connecting" && current.state !== "qr_pending") {
      void provider.start().catch((error) => {
        request.log.warn({ err: error }, "Falha ao iniciar sess\xE3o WPPConnect");
      });
    }
    return reply.code(202).send(whatsAppStatusSchema.parse(provider.status()));
  });
}

// apps/api/src/app.ts
var API_PREFIX = "/api/v1";
function resolveDependencies(deps) {
  if (deps.ai && deps.whatsapp) {
    return { ai: deps.ai, whatsapp: deps.whatsapp };
  }
  const env = loadApiEnv();
  return {
    ai: deps.ai ?? createAiClient({ baseUrl: env.AI_SERVICE_URL }),
    whatsapp: deps.whatsapp ?? createWhatsAppProvider(env)
  };
}
function buildApp(options = {}, partialDeps = {}) {
  const app = Fastify(options);
  const deps = resolveDependencies(partialDeps);
  app.register(healthRoutes, { prefix: API_PREFIX });
  app.register(
    async (instance) => {
      registerAiRoutes(instance, deps.ai);
      registerWhatsAppRoutes(instance, deps.whatsapp);
      const env = loadApiEnv();
      if (env.DATABASE_URL && env.AUTH_SECRET) {
        registerAuthRoutes(
          instance,
          createAuthService({
            repository: createAuthRepository(createDatabase(env.DATABASE_URL).db),
            secret: env.AUTH_SECRET,
            ttlMinutes: env.SESSION_TTL_MINUTES
          })
        );
      } else {
        instance.log.warn(
          "M\xF3dulo de autentica\xE7\xE3o desabilitado: configure DATABASE_URL e AUTH_SECRET (32+ caracteres)."
        );
      }
    },
    { prefix: API_PREFIX }
  );
  app.addHook("onClose", async () => {
    await deps.whatsapp.stop();
  });
  return app;
}

// apps/api/src/config/load-env.ts
import { existsSync } from "fs";
import { resolve as resolve2 } from "path";
function loadRootEnv() {
  const candidates = [
    resolve2(process.cwd(), ".env"),
    resolve2(import.meta.dirname, "../../../../.env"),
    resolve2(import.meta.dirname, "../../../.env")
  ];
  const envPath = candidates.find((candidate) => existsSync(candidate));
  if (envPath) {
    process.loadEnvFile(envPath);
  }
}

// apps/api/src/server.ts
async function main() {
  loadRootEnv();
  const env = loadApiEnv();
  const app = buildApp(
    { logger: { level: env.LOG_LEVEL } },
    {
      ai: createAiClient({ baseUrl: env.AI_SERVICE_URL }),
      whatsapp: createWhatsAppProvider(env)
    }
  );
  const shutdown = async (signal) => {
    app.log.info({ signal }, "Encerrando API");
    await app.close();
  };
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
}
main().catch((error) => {
  console.error("Falha ao iniciar a API:", error);
  process.exit(1);
});
//# sourceMappingURL=server.js.map