export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

/**
 * Catálogo dos jobs planejados. Os horários são padrões iniciais e devem ser
 * confirmados com o gestor antes de entrar em produção; a Fase 2 conecta este
 * catálogo ao BullMQ/Redis e aos handlers reais.
 */
export const JOB_CATALOG = [
  {
    name: 'billing.thursday-reminder',
    module: 'billing',
    description: 'Envia o lembrete de fechamento semanal na quinta-feira.',
    cron: '0 9 * * 4',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'billing.saturday-charge',
    module: 'billing',
    description: 'Gera e cobra a fatura semanal no sábado.',
    cron: '0 8 * * 6',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'mileage.saturday-request',
    module: 'mileage',
    description: 'Solicita a foto do painel (km e bateria) no sábado.',
    cron: '0 9 * * 6',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'loyalty.weekly-score',
    module: 'loyalty',
    description: 'Atualiza o placar de semanas em dia e a 26ª semana grátis.',
    cron: '0 10 * * 6',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'notifications.dispatch-outbox',
    module: 'notifications',
    description: 'Despacha a outbox pendente com idempotência e retentativas.',
    cron: '* * * * *',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'documents.ocr-retry',
    module: 'documents',
    description: 'Reprocessa documentos cujo OCR falhou ou ficou em revisão.',
    cron: '*/15 * * * *',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 2',
  },
  {
    name: 'reports.weekly-summary',
    module: 'reports',
    description: 'Consolida o resumo gerencial semanal para o gestor.',
    cron: '0 18 * * 6',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 3',
  },
  {
    name: 'maintenance.check-alerts',
    module: 'maintenance',
    description: 'Verifica revisões por km e dispara alertas.',
    cron: '0 8 * * *',
    timezone: DEFAULT_TIMEZONE,
    phase: 'Fase 3',
  },
] as const;

export type JobDefinition = (typeof JOB_CATALOG)[number];
export type JobName = JobDefinition['name'];
