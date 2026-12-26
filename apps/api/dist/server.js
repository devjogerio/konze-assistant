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
  WHATSAPP_API_VERSION: z.preprocess(emptyToUndefined, z.string().min(1).default("v21.0"))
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

// packages/contracts/src/error.ts
import { z as z3 } from "zod";
var apiErrorSchema = z3.object({
  code: z3.string().min(1),
  message: z3.string().min(1),
  requestId: z3.string().optional(),
  details: z3.unknown().optional()
});

// packages/contracts/src/health.ts
import { z as z4 } from "zod";
var API_SERVICE_NAME = "konze-api";
var healthResponseSchema = z4.object({
  status: z4.literal("ok"),
  service: z4.literal(API_SERVICE_NAME),
  version: z4.string().min(1),
  timestamp: z4.string().min(1)
});

// packages/core/src/domain/money.ts
var brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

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

// packages/contracts/src/plans.ts
import { z as z5 } from "zod";
var planCodeSchema = z5.enum(PLAN_CODES);
var paginationQuerySchema = z5.object({
  page: z5.coerce.number().int().min(1).default(1),
  pageSize: z5.coerce.number().int().min(1).max(100).default(20)
});

// packages/contracts/src/whatsapp.ts
import { z as z6 } from "zod";
var WHATSAPP_PROVIDERS = ["cloud_api", "wppconnect"];
var whatsAppProviderSchema = z6.enum(WHATSAPP_PROVIDERS);
var WHATSAPP_STATES = [
  "disconnected",
  "connecting",
  "qr_pending",
  "connected",
  "error"
];
var whatsAppStateSchema = z6.enum(WHATSAPP_STATES);
var whatsAppStatusSchema = z6.object({
  provider: whatsAppProviderSchema,
  state: whatsAppStateSchema,
  detail: z6.string().nullable(),
  session: z6.string().nullable(),
  qr: z6.string().nullable()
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
    async sendText(toPhone, text) {
      if (!configured) {
        throw new WhatsAppNotConfiguredError(
          "Cloud API sem WHATSAPP_PHONE_NUMBER_ID/ACCESS_TOKEN."
        );
      }
      const body = text.trim();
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
    async sendText(toPhone, text) {
      const chatId = toWhatsAppChatId(toPhone);
      const body = text.trim();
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