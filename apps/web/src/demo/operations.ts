/**
 * Regras operacionais puras do modo demonstração: templates, validações,
 * cálculo de PIX/QR, leitura simulada do painel e o reducer do estado demo.
 */

import {
  DEMO_INCIDENTS,
  DEMO_TEMPLATES,
  DEMO_THREADS,
  DEMO_VEHICLES,
  DEFAULT_SETTINGS,
  DEPOSIT_TOTAL_CENTS,
  EXTRA_KM_CENTS,
  KM_INCLUDED,
  PIX_KEY,
  RECENT_ACTIVITY,
  WEEKLY_AMOUNT_CENTS,
  type BillingStatus,
  type DemoActivity,
  type DemoIncident,
  type DemoProfile,
  type DemoThread,
  type DemoVehicle,
  type MessageTemplate,
  type OperationalSettings,
  type PaymentMethod,
  type ThreadActionKind,
  type VehicleStatus,
} from './data';
import {
  excessKm,
  formatBRL,
  formatCentsInput,
  parseBRLToCents,
  todayShortLabel,
  nowTimeLabel,
} from './format';

/* ==========================================================================
   Templates
   ========================================================================== */

export interface TemplateVariable {
  readonly key: string;
  readonly label: string;
  readonly sample: string;
}

export const TEMPLATE_VARIABLES: readonly TemplateVariable[] = [
  { key: 'nome_motorista', label: 'Nome do motorista', sample: 'João Silva' },
  { key: 'placa', label: 'Placa', sample: 'ABC-1D23' },
  { key: 'valor_pix', label: 'Valor PIX', sample: 'R$ 1.150,00' },
];

export const DEFAULT_SAMPLE_VARS: Readonly<Record<string, string>> = Object.fromEntries(
  TEMPLATE_VARIABLES.map((variable) => [variable.key, variable.sample]),
);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Troca {{variavel}}, {variavel} ou (variavel) pelo valor; desconhecidas ficam como estão. */
export function renderTemplate(
  content: string,
  vars: Readonly<Record<string, string>> = DEFAULT_SAMPLE_VARS,
): string {
  let output = content;
  for (const variable of TEMPLATE_VARIABLES) {
    const value = vars[variable.key] ?? variable.sample;
    const key = escapeRegExp(variable.key);
    const pattern = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}|\\{${key}\\}|\\(${key}\\)`, 'g');
    output = output.replace(pattern, value);
  }
  return output;
}

/** Lista variáveis desconhecidas entre chaves duplas para avisar no editor. */
export function unknownTemplateVariables(content: string): string[] {
  const known = new Set(TEMPLATE_VARIABLES.map((variable) => variable.key));
  const found = new Set<string>();
  const pattern = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let match = pattern.exec(content);
  while (match) {
    const key = match[1] ?? '';
    if (key && !known.has(key)) found.add(key);
    match = pattern.exec(content);
  }
  return [...found];
}

export function sampleVarsFor(vehicle: DemoVehicle): Record<string, string> {
  return {
    nome_motorista: vehicle.driver || 'Motorista',
    placa: vehicle.plate,
    valor_pix: formatBRL(vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS),
  };
}

export function findTemplateByKind(
  templates: readonly MessageTemplate[],
  kind: ThreadActionKind,
): MessageTemplate | undefined {
  const preferred: Record<ThreadActionKind, string> = {
    reminder: 'tpl-cobranca',
    weekly_charge: 'tpl-cobranca',
    pix_confirm: 'tpl-pix',
    photo_request: 'tpl-painel',
    loyalty: 'tpl-fidelidade',
    message: 'tpl-cobranca',
    send_now: 'tpl-cobranca',
  };
  return (
    templates.find((template) => template.id === preferred[kind]) ??
    templates.find((template) => template.id === preferred.message) ??
    templates[0]
  );
}

export function threadActionBody(
  kind: ThreadActionKind,
  thread: DemoThread,
  vehicle: DemoVehicle | undefined,
  templates: readonly MessageTemplate[],
): string {
  const template = findTemplateByKind(templates, kind);
  const vars = vehicle
    ? sampleVarsFor(vehicle)
    : { ...DEFAULT_SAMPLE_VARS, nome_motorista: thread.driver, placa: thread.plate };
  return renderTemplate(template?.content ?? '', vars);
}

/** Resultado de uma ação rápida de WhatsApp: título, meta, estado e tom do card. */
export function threadActionPresentation(
  kind: ThreadActionKind,
  thread: DemoThread,
  vehicle: DemoVehicle | undefined,
): Pick<DemoThread, 'title' | 'meta' | 'state' | 'tone'> {
  switch (kind) {
    case 'reminder':
    case 'weekly_charge':
      return {
        title: 'Lembrete de Cobrança',
        meta: `${thread.vehicle} - ${formatBRL(vehicle?.billingAmountCents ?? WEEKLY_AMOUNT_CENTS)}`,
        state: 'Lembrete enviado agora',
        tone: 'warn',
      };
    case 'pix_confirm':
      return {
        title: 'Comprovante PIX validado',
        meta: `${formatBRL(vehicle?.billingAmountCents ?? WEEKLY_AMOUNT_CENTS)} • Pago via PIX`,
        state: 'Confirmação enviada',
        tone: 'ok',
      };
    case 'photo_request':
      return {
        title: 'Foto do Painel',
        meta: 'Pedido de foto enviado • leitura IA pendente',
        state: 'Aguardando foto',
        tone: 'info',
      };
    case 'loyalty':
      return {
        title: 'Aviso 26ª Semana Grátis',
        meta: '25/25 semanas em dia • elegível',
        state: 'Aviso enviado',
        tone: 'ok',
      };
    case 'send_now':
      return {
        title: thread.title,
        meta: thread.meta,
        state: 'Mensagem disparada agora',
        tone: thread.tone,
      };
    case 'message':
    default:
      return { title: thread.title, meta: thread.meta, state: 'Mensagem enviada', tone: thread.tone };
  }
}

/* ==========================================================================
   Validações de formulários
   ========================================================================== */

export interface VehicleDraft {
  readonly plate: string;
  readonly model: string;
  readonly driver: string;
  readonly status: VehicleStatus;
  readonly battery: string;
  readonly kmWeek: string;
}

export type FieldErrors = Record<string, string>;

export const PLATE_PATTERN = /^[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}$/;

export function normalizePlate(plate: string): string {
  return plate.trim().toUpperCase();
}

export function validateVehicleDraft(draft: VehicleDraft): FieldErrors {
  const errors: FieldErrors = {};
  const plate = normalizePlate(draft.plate);
  if (!plate) errors.plate = 'Informe a placa do veículo.';
  else if (!PLATE_PATTERN.test(plate)) errors.plate = 'Placa inválida. Use o formato ABC-1D23.';
  if (draft.model.trim().length < 2) errors.model = 'Informe o modelo do veículo.';
  if (draft.status !== 'disponivel' && draft.driver.trim().length < 2) {
    errors.driver = 'Informe o motorista responsável.';
  }
  const battery = Number(draft.battery);
  if (!Number.isFinite(battery) || battery < 0 || battery > 100) {
    errors.battery = 'Bateria deve ficar entre 0 e 100%.';
  }
  const km = Number(draft.kmWeek);
  if (!Number.isFinite(km) || km < 0) errors.kmWeek = 'Quilometragem inválida.';
  return errors;
}

export function validateTemplateDraft(name: string, content: string): FieldErrors {
  const errors: FieldErrors = {};
  if (name.trim().length < 3) errors.name = 'Dê um nome com pelo menos 3 caracteres.';
  if (content.trim().length < 10) errors.content = 'Escreva a mensagem do template.';
  const unknown = unknownTemplateVariables(content);
  if (unknown.length > 0) {
    errors.content = `Variável desconhecida: ${unknown.map((key) => `{{${key}}}`).join(', ')}.`;
  }
  return errors;
}

export interface RuleDraft {
  readonly depositValue: string;
  readonly depositMethods: string;
  readonly freeWeekAfterWeeks: string;
  readonly loyaltyEnabled: boolean;
}

export function validateRuleDraft(draft: RuleDraft): FieldErrors {
  const errors: FieldErrors = {};
  const cents = parseBRLToCents(draft.depositValue);
  if (!Number.isFinite(cents) || cents <= 0) errors.depositValue = 'Informe um valor de caução válido.';
  else if (cents > 10_000_00) errors.depositValue = 'Valor máximo permitido: R$ 10.000,00.';
  const weeks = Number(draft.freeWeekAfterWeeks);
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) {
    errors.freeWeekAfterWeeks = 'Use um número inteiro entre 1 e 52 semanas.';
  }
  if (draft.depositMethods.trim().length < 3) {
    errors.depositMethods = 'Informe as formas de pagamento aceitas.';
  }
  return errors;
}

export function ruleDraftFromSettings(settings: OperationalSettings): RuleDraft {
  return {
    depositValue: formatCentsInput(settings.depositValueCents),
    depositMethods: settings.depositMethods,
    freeWeekAfterWeeks: String(settings.freeWeekAfterWeeks),
    loyaltyEnabled: settings.loyaltyEnabled,
  };
}

export function validateIncidentDraft(type: string, description: string): FieldErrors {
  const errors: FieldErrors = {};
  if (type !== 'sinistro' && type !== 'manutencao') errors.type = 'Selecione o tipo de ocorrência.';
  if (description.trim().length < 8) {
    errors.description = 'Descreva a ocorrência com pelo menos 8 caracteres.';
  }
  return errors;
}

export function validatePaymentAmount(amountText: string): FieldErrors {
  const errors: FieldErrors = {};
  const cents = parseBRLToCents(amountText);
  if (!Number.isFinite(cents) || cents <= 0) {
    errors.amount = 'Informe um valor maior que zero.';
  }
  return errors;
}

/* ==========================================================================
   PIX e QR Code demonstrativo
   ========================================================================== */

export function buildPixPayload(plate: string, amountCents: number): string {
  const cleanPlate = plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return `PIX-KONZE|${PIX_KEY}|${cleanPlate}|${(amountCents / 100).toFixed(2)}`;
}

function seedFromString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Matriz booleana determinística que desenha um QR Code ilustrativo (demo). */
export function pseudoQrMatrix(seed: string, size = 21): boolean[][] {
  const matrix: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );
  let state = seedFromString(seed) || 1;
  const nextBit = (): boolean => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return (state & 1) === 1;
  };
  for (let row = 0; row < size; row += 1) {
    const line = matrix[row];
    if (!line) continue;
    for (let column = 0; column < size; column += 1) {
      line[column] = nextBit();
    }
  }
  const finder = (top: number, left: number): void => {
    for (let row = 0; row < 7; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        const border = row === 0 || row === 6 || column === 0 || column === 6;
        const core = row >= 2 && row <= 4 && column >= 2 && column <= 4;
        const target = matrix[top + row];
        if (target) target[left + column] = border || core;
      }
    }
  };
  const clearSeparator = (top: number, left: number): void => {
    for (let row = -1; row <= 7; row += 1) {
      for (let column = -1; column <= 7; column += 1) {
        const insideFinder = row >= 0 && row <= 6 && column >= 0 && column <= 6;
        const target = matrix[top + row];
        if (!insideFinder && target && left + column >= 0 && left + column < size) {
          target[left + column] = false;
        }
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);
  clearSeparator(0, 0);
  clearSeparator(0, size - 7);
  clearSeparator(size - 7, 0);
  return matrix;
}

/* ==========================================================================
   Leitura simulada do painel (OCR/IA) e cálculo de km
   ========================================================================== */

export interface PanelReading {
  readonly odometerKm: number;
  readonly battery: number;
  readonly kmWeek: number;
  readonly confidence: number;
  readonly ok: boolean;
}

/**
 * Leitura ilustrativa do painel. Cada tentativa ("Tirar nova foto") varia um
 * pouco a quilometragem/bateria para simular o OCR com revisão humana.
 */
export function mockPanelReading(vehicle: DemoVehicle, attempt = 0): PanelReading {
  const kmDelta = 12 + ((attempt * 17 + vehicle.plate.length * 3) % 41);
  const odometerKm = vehicle.odometerKm + kmDelta;
  const batteryDelta = ((attempt % 3) - 1) * 2;
  const battery = Math.max(5, Math.min(100, vehicle.battery + batteryDelta));
  const kmWeek = vehicle.kmWeek + kmDelta;
  return {
    odometerKm,
    battery,
    kmWeek,
    confidence: 96 - (attempt % 3),
    ok: true,
  };
}

export interface ExcessInvoicePreview {
  readonly km: number;
  readonly cents: number;
  readonly baseCents: number;
  readonly totalCents: number;
}

export function previewExcessInvoice(vehicle: DemoVehicle): ExcessInvoicePreview {
  const excess = excessKm(vehicle.kmWeek);
  const baseCents = vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS;
  return {
    km: excess.km,
    cents: excess.cents,
    baseCents,
    totalCents: baseCents + excess.cents,
  };
}

/** Trilha de cálculo do excedente exibida na tela de quilometragem. */
export function excessBreakdown(kmWeek: number): string {
  const { km, cents } = excessKm(kmWeek);
  return `${km} km x ${formatBRL(EXTRA_KM_CENTS)} / km = ${formatBRL(cents)}`;
}

/* ==========================================================================
   Store demo: estado, ações e reducer
   ========================================================================== */

export interface DemoState {
  readonly vehicles: readonly DemoVehicle[];
  readonly threads: readonly DemoThread[];
  readonly templates: readonly MessageTemplate[];
  readonly settings: OperationalSettings;
  readonly incidents: readonly DemoIncident[];
  readonly activities: readonly DemoActivity[];
  readonly profile: DemoProfile;
}

export function createInitialState(): DemoState {
  return {
    vehicles: DEMO_VEHICLES.map((vehicle) => ({ ...vehicle })),
    threads: DEMO_THREADS.map((thread) => ({
      ...thread,
      messages: thread.messages.map((message) => ({ ...message })),
    })),
    templates: DEMO_TEMPLATES.map((template) => ({ ...template })),
    settings: { ...DEFAULT_SETTINGS },
    incidents: DEMO_INCIDENTS.map((incident) => ({ ...incident })),
    activities: RECENT_ACTIVITY.map((activity) => ({ ...activity })),
    profile: {
      id: 'user-default',
      photoUrl: '/logo.svg',
      displayName: 'Gestor Konze',
      email: 'gestor@konze.locadora',
      phone: '+55 11 99999-9999',
      notificationPreferences: {
        emailNotifications: true,
        whatsappNotifications: true,
        newVehicleNotifications: true,
        billingNotifications: true,
        incidentNotifications: true,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };
}

export interface NewVehicleDraft {
  readonly plate: string;
  readonly model: string;
  readonly driver: string;
  readonly status: VehicleStatus;
  readonly battery: number;
  readonly kmWeek: number;
}

export interface NewIncidentDraft {
  readonly vehicleId: string;
  readonly type: 'sinistro' | 'manutencao';
  readonly description: string;
}

export type DemoAction =
  | { type: 'RESET' }
  | { type: 'ADD_VEHICLE'; draft: NewVehicleDraft }
  | { type: 'DELETE_VEHICLE'; id: string }
  | { type: 'TOGGLE_BLOCK'; id: string }
  | { type: 'REQUEST_PANEL_PHOTO'; id: string }
  | { type: 'CONFIRM_VISTORIA'; id: string; odometerKm: number; battery: number; kmWeek: number }
  | {
      type: 'UPDATE_VEHICLE';
      id: string;
      patch: Partial<
        Pick<DemoVehicle, 'model' | 'driver' | 'battery' | 'status' | 'billing' | 'billingAmountCents' | 'billingNote' | 'kmWeek' | 'odometerKm' | 'panelPhoto' | 'depositPaid' | 'loyaltyWeeks'>
      >;
    }
  | { type: 'REGISTER_PAYMENT'; id: string; method: PaymentMethod; amountCents?: number }
  | {
      type: 'UPDATE_INVOICE';
      id: string;
      amountCents: number;
      billing: BillingStatus;
      note?: string;
    }
  | { type: 'WAIVE_INVOICE'; id: string }
  | { type: 'CANCEL_INVOICE'; id: string }
  | { type: 'POSTPONE_INVOICE'; id: string; days: number }
  | { type: 'INCLUDE_EXCESS'; id: string }
  | {
      type: 'ADD_THREAD_MESSAGE';
      threadId: string;
      from: 'assistant' | 'driver';
      text: string;
      patch?: Partial<Pick<DemoThread, 'title' | 'meta' | 'state' | 'tone' | 'unread'>>;
    }
  | { type: 'MARK_THREAD_READ'; threadId: string }
  | { type: 'SAVE_TEMPLATE'; template: MessageTemplate; isNew: boolean }
  | { type: 'DELETE_TEMPLATE'; id: string }
  | { type: 'UPDATE_SETTINGS'; settings: OperationalSettings }
  | { type: 'REGISTER_INCIDENT'; draft: NewIncidentDraft }
  | { type: 'UPDATE_INCIDENT'; id: string; status: DemoIncident['status'] }
  | { type: 'SET_CHARGER_DELIVERED'; id: string; delivered: boolean }
  | { type: 'ADD_ACTIVITY'; text: string; tone?: DemoActivity['tone'] }
  | { type: 'SAVE_PROFILE'; profile: DemoProfile };

function makeId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}-${random.slice(0, 8)}`;
}

function pushActivity(
  activities: readonly DemoActivity[],
  text: string,
  tone: DemoActivity['tone'] = 'info',
  time = 'agora',
): readonly DemoActivity[] {
  const entry: DemoActivity = { id: makeId('a'), time, tone, text };
  return [entry, ...activities].slice(0, 8);
}

function mapVehicle(
  state: DemoState,
  id: string,
  update: (vehicle: DemoVehicle) => DemoVehicle,
): DemoState {
  return {
    ...state,
    vehicles: state.vehicles.map((vehicle) => (vehicle.id === id ? update(vehicle) : vehicle)),
  };
}

function mapThread(
  state: DemoState,
  threadId: string,
  update: (thread: DemoThread) => DemoThread,
): DemoState {
  return {
    ...state,
    threads: state.threads.map((thread) => (thread.id === threadId ? update(thread) : thread)),
  };
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'RESET':
      return createInitialState();

    case 'ADD_VEHICLE': {
      const { draft } = action;
      const id = makeId('v');
      const vehicle: DemoVehicle = {
        id,
        model: draft.model.trim(),
        plate: normalizePlate(draft.plate),
        driver: draft.driver.trim(),
        billing: 'pago',
        billingAmountCents: draft.status === 'disponivel' ? 0 : WEEKLY_AMOUNT_CENTS,
        billingNote: draft.status === 'disponivel' ? 'Disponível' : 'Pago',
        status: draft.status,
        battery: draft.battery,
        kmWeek: draft.kmWeek,
        odometerKm: draft.kmWeek,
        panelPhoto: true,
        nextMaintenanceKm: Math.max(10_000, draft.kmWeek + 10_000),
        chargerOk: true,
        chargerSerial: `EV-CH-220V-${100 + state.vehicles.length}`,
        chargerDelivered: draft.status !== 'disponivel',
        loyaltyWeeks: 0,
        depositPaid: 0,
        blocked: false,
      };
      return {
        ...state,
        vehicles: [vehicle, ...state.vehicles],
        activities: pushActivity(state.activities, `Veículo ${vehicle.plate} cadastrado na frota`, 'ok'),
      };
    }

    case 'DELETE_VEHICLE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      return {
        ...state,
        vehicles: state.vehicles.filter((vehicle) => vehicle.id !== action.id),
        activities: pushActivity(state.activities, `Veículo ${target.plate} removido com auditoria`, 'warn'),
      };
    }

    case 'TOGGLE_BLOCK': {
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        blocked: !vehicle.blocked,
      }));
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const blocked = !target.blocked;
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Veículo ${target.plate} ${blocked ? 'bloqueado' : 'desbloqueado'} pelo gestor`,
          blocked ? 'warn' : 'ok',
        ),
      };
    }

    case 'REQUEST_PANEL_PHOTO': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      return {
        ...mapVehicle(state, action.id, (vehicle) => ({ ...vehicle, panelPhoto: false })),
        activities: pushActivity(
          state.activities,
          `Foto do painel solicitada a ${target.driver || target.plate}`,
          'info',
        ),
      };
    }

    case 'CONFIRM_VISTORIA': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        panelPhoto: true,
        odometerKm: action.odometerKm,
        battery: action.battery,
        kmWeek: Math.max(0, action.kmWeek),
      }));
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Vistoria do painel confirmada: ${action.odometerKm.toLocaleString('pt-BR')} km · ${action.battery}% · ${target.plate}`,
          'ok',
        ),
      };
    }

    case 'UPDATE_VEHICLE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      return {
        ...mapVehicle(state, action.id, (vehicle) => ({ ...vehicle, ...action.patch })),
        activities: pushActivity(state.activities, `Cadastro de ${target.plate} atualizado`, 'info'),
      };
    }

    case 'REGISTER_PAYMENT': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billing: 'pago',
        billingAmountCents: action.amountCents ?? vehicle.billingAmountCents,
        billingNote: 'Recebido hoje, agora',
        blocked: false,
        paidVia: action.method,
      }));
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Pagamento de ${formatBRL(action.amountCents ?? target.billingAmountCents)} confirmado via ${action.method} · ${target.plate}`,
          'ok',
        ),
      };
    }

    case 'UPDATE_INVOICE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billing: action.billing,
        billingAmountCents: action.amountCents,
        billingNote:
          action.note ??
          (action.billing === 'pago'
            ? 'Pago'
            : action.billing === 'atrasado'
              ? 'Atrasado'
              : 'Pendente'),
        paidVia: action.billing === 'pago' ? vehicle.paidVia : undefined,
      }));
      return {
        ...next,
        activities: pushActivity(state.activities, `Fatura de ${target.plate} atualizada`, 'info'),
      };
    }

    case 'WAIVE_INVOICE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billing: 'pago',
        billingNote: 'Isento pelo gestor',
        paidVia: undefined,
      }));
      return {
        ...next,
        activities: pushActivity(state.activities, `Fatura de ${target.plate} isentada`, 'info'),
      };
    }

    case 'CANCEL_INVOICE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billing: 'pago',
        billingAmountCents: 0,
        billingNote: 'Fatura cancelada',
        paidVia: undefined,
      }));
      return {
        ...next,
        activities: pushActivity(state.activities, `Fatura de ${target.plate} cancelada`, 'warn'),
      };
    }

    case 'POSTPONE_INVOICE': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billing: 'pendente',
        billingNote: `Prorrogado por ${action.days} ${action.days === 1 ? 'dia' : 'dias'}`,
      }));
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Vencimento de ${target.plate} prorrogado por ${action.days} dias`,
          'info',
        ),
      };
    }

    case 'INCLUDE_EXCESS': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const excess = excessKm(target.kmWeek);
      if (excess.km <= 0 || target.excessInvoiced) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        billingAmountCents: (vehicle.billingAmountCents || WEEKLY_AMOUNT_CENTS) + excess.cents,
        billing: vehicle.billing === 'pago' ? 'pendente' : vehicle.billing,
        billingNote: `Excedente de ${excess.km} km incluído (${formatBRL(excess.cents)})`,
        excessInvoiced: true,
      }));
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Excedente de ${excess.km} km (${formatBRL(excess.cents)}) incluído na fatura de ${target.plate}`,
          'ok',
        ),
      };
    }

    case 'ADD_THREAD_MESSAGE': {
      const time = nowTimeLabel();
      const message = { id: makeId('m'), from: action.from, text: action.text, time };
      return {
        ...state,
        threads: state.threads.map((thread) =>
          thread.id === action.threadId
            ? {
                ...thread,
                ...action.patch,
                unread: action.patch?.unread ?? false,
                messages: [...thread.messages, message],
              }
            : thread,
        ),
        activities: pushActivity(state.activities, `Mensagem do assistente enviada para a conversa`, 'info'),
      };
    }

    case 'MARK_THREAD_READ': {
      return mapThread(state, action.threadId, (thread) => ({ ...thread, unread: false }));
    }

    case 'SAVE_TEMPLATE': {
      const templates = action.isNew
        ? [...state.templates, action.template]
        : state.templates.map((template) =>
            template.id === action.template.id ? action.template : template,
          );
      return {
        ...state,
        templates,
        activities: pushActivity(
          state.activities,
          `Template “${action.template.name}” ${action.isNew ? 'criado' : 'atualizado'}`,
          'ok',
        ),
      };
    }

    case 'DELETE_TEMPLATE': {
      const target = state.templates.find((template) => template.id === action.id);
      if (!target) return state;
      return {
        ...state,
        templates: state.templates.filter((template) => template.id !== action.id),
        activities: pushActivity(state.activities, `Template “${target.name}” excluído`, 'warn'),
      };
    }

    case 'UPDATE_SETTINGS': {
      return {
        ...state,
        settings: { ...action.settings },
        activities: pushActivity(state.activities, 'Regras operacionais atualizadas', 'ok'),
      };
    }

    case 'REGISTER_INCIDENT': {
      const vehicle = state.vehicles.find((item) => item.id === action.draft.vehicleId);
      if (!vehicle) return state;
      const incident: DemoIncident = {
        id: makeId('inc'),
        protocol: `PROT-${todayShortLabel().replace('/', '')}-${String(state.incidents.length + 241).padStart(4, '0')}`,
        vehicleId: vehicle.id,
        plate: vehicle.plate,
        driver: vehicle.driver || 'Motorista',
        type: action.draft.type,
        description: action.draft.description.trim(),
        status: 'aberto',
        date: `${todayShortLabel()} ${nowTimeLabel()}`,
        gps: true,
        photos: 0,
        bulletin: action.draft.type === 'sinistro',
      };
      return {
        ...state,
        incidents: [incident, ...state.incidents],
        activities: pushActivity(
          state.activities,
          `${action.draft.type === 'sinistro' ? 'Sinistro' : 'Manutenção'} registrado · ${vehicle.plate} (${incident.protocol})`,
          'warn',
        ),
      };
    }

    case 'UPDATE_INCIDENT': {
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.id === action.id ? { ...incident, status: action.status } : incident,
        ),
      };
    }

    case 'SET_CHARGER_DELIVERED': {
      const target = state.vehicles.find((vehicle) => vehicle.id === action.id);
      if (!target) return state;
      const next = mapVehicle(state, action.id, (vehicle) => ({
        ...vehicle,
        chargerDelivered: action.delivered,
        chargerOk: action.delivered ? true : vehicle.chargerOk,
      }));
      return {
        ...next,
        activities: pushActivity(
          state.activities,
          `Carregador 220V de ${target.plate} ${action.delivered ? 'entregue ao motorista' : 'registrado como devolvido'}`,
          'ok',
        ),
      };
    }

    case 'ADD_ACTIVITY': {
      return { ...state, activities: pushActivity(state.activities, action.text, action.tone ?? 'info') };
    }

    case 'SAVE_PROFILE': {
      const { profile } = action;
      if (!profile) return state;
      return {
        ...state,
        profile: {
          ...state.profile,
          ...profile,
          updatedAt: new Date(),
        },
      };
    }

    default:
      return state;
  }
}

export { DEPOSIT_TOTAL_CENTS, KM_INCLUDED, EXTRA_KM_CENTS };
