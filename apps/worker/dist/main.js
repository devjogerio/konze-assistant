// apps/worker/src/jobs/catalog.ts
var DEFAULT_TIMEZONE = "America/Sao_Paulo";
var JOB_CATALOG = [
  {
    name: "billing.thursday-reminder",
    module: "billing",
    description: "Envia o lembrete de fechamento semanal na quinta-feira.",
    cron: "0 9 * * 4",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "billing.saturday-charge",
    module: "billing",
    description: "Gera e cobra a fatura semanal no s\xE1bado.",
    cron: "0 8 * * 6",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "mileage.saturday-request",
    module: "mileage",
    description: "Solicita a foto do painel (km e bateria) no s\xE1bado.",
    cron: "0 9 * * 6",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "loyalty.weekly-score",
    module: "loyalty",
    description: "Atualiza o placar de semanas em dia e a 26\xAA semana gr\xE1tis.",
    cron: "0 10 * * 6",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "notifications.dispatch-outbox",
    module: "notifications",
    description: "Despacha a outbox pendente com idempot\xEAncia e retentativas.",
    cron: "* * * * *",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "documents.ocr-retry",
    module: "documents",
    description: "Reprocessa documentos cujo OCR falhou ou ficou em revis\xE3o.",
    cron: "*/15 * * * *",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 2"
  },
  {
    name: "reports.weekly-summary",
    module: "reports",
    description: "Consolida o resumo gerencial semanal para o gestor.",
    cron: "0 18 * * 6",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 3"
  },
  {
    name: "maintenance.check-alerts",
    module: "maintenance",
    description: "Verifica revis\xF5es por km e dispara alertas.",
    cron: "0 8 * * *",
    timezone: DEFAULT_TIMEZONE,
    phase: "Fase 3"
  }
];

// apps/worker/src/main.ts
function main() {
  console.log(`Konze worker: ${JOB_CATALOG.length} jobs planejados (BullMQ entra na Fase 2).`);
  for (const job of JOB_CATALOG) {
    console.log(`- ${job.name} | ${job.cron} (${job.timezone}) | ${job.phase}`);
  }
}
main();
//# sourceMappingURL=main.js.map