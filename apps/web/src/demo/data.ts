/**
 * Dados fictícios do modo demonstração (GitHub Pages e prévia do app mobile).
 * Valores, nomes, veículos e mensagens seguem os mockups oficiais v2
 * (abas Frota, Cobranças e WhatsApp + fluxos 08 a 13).
 */

export const WEEKLY_AMOUNT_CENTS = 115_000;
export const KM_INCLUDED = 1_800;
export const EXTRA_KM_CENTS = 88;
export const DEPOSIT_INSTALLMENT_CENTS = 15_000;
export const DEPOSIT_INSTALLMENTS = 9;
/** Caução padrão de R$ 1.500,00: adesão + 9 parcelas semanais de R$ 150,00. */
export const DEPOSIT_TOTAL_CENTS = DEPOSIT_INSTALLMENT_CENTS * (DEPOSIT_INSTALLMENTS + 1);
/** Valor de cada uma das 9 parcelas semanais para um total de caução informado. */
export const depositInstallmentCents = (totalCents: number): number =>
  Math.round(totalCents / (DEPOSIT_INSTALLMENTS + 1));
export const CHARGER_REPLACEMENT_CENTS = 150_000;
export const PIX_KEY = 'financeiro@konzelocadora.com.br';
export const UNIVERSO_PHONE = '0800 222 8000';
export const UNIVERSO_REGISTRATION = '1641362';

export type BillingStatus = 'pago' | 'pendente' | 'atrasado';

export type DemoProfile = {
  id: string;
  photoUrl: string;
  displayName: string;
  email: string;
  phone: string;
  notificationPreferences: NotificationPreferences;
  createdAt: Date;
  updatedAt: Date;
};

export interface NotificationPreferences {
  emailNotifications: boolean;
  whatsappNotifications: boolean;
  newVehicleNotifications: boolean;
  billingNotifications: boolean;
  incidentNotifications: boolean;
}
export type VehicleStatus = 'locado' | 'devolucao' | 'disponivel';
export type PaymentMethod = 'PIX' | 'Cartão' | 'Dinheiro';

export interface DemoVehicle {
  readonly id: string;
  readonly model: string;
  readonly plate: string;
  readonly driver: string;
  readonly billing: BillingStatus;
  /** Valor desta fatura em centavos (0 para veículo disponível, sem locação). */
  readonly billingAmountCents: number;
  /** Texto complementar da fatura, ex.: "Recebido hoje, 10:15" ou "Atrasado (2 dias)". */
  readonly billingNote: string;
  readonly status: VehicleStatus;
  readonly battery: number;
  /** Quilômetros rodados na semana corrente. */
  readonly kmWeek: number;
  readonly odometerKm: number;
  readonly panelPhoto: boolean;
  readonly nextMaintenanceKm: number;
  readonly chargerOk: boolean;
  readonly chargerSerial: string;
  readonly chargerDelivered: boolean;
  readonly loyaltyWeeks: number;
  readonly depositPaid: number;
  readonly blocked: boolean;
  readonly notes?: string;
  readonly excessInvoiced?: boolean;
  readonly paidVia?: PaymentMethod;
}

export const DEMO_VEHICLES: readonly DemoVehicle[] = [
  {
    id: 'v1',
    model: 'BYD Dolphin',
    plate: 'ABC-1D23',
    driver: 'João Silva',
    billing: 'pago',
    billingAmountCents: 115_000,
    billingNote: 'Recebido hoje, 10:15',
    status: 'locado',
    battery: 88,
    kmWeek: 352,
    odometerKm: 42_350,
    panelPhoto: true,
    nextMaintenanceKm: 50_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-101',
    chargerDelivered: true,
    loyaltyWeeks: 25,
    depositPaid: 9,
    blocked: false,
    paidVia: 'PIX',
  },
  {
    id: 'v2',
    model: 'Volvo EX30',
    plate: 'XYZ-9A88',
    driver: 'Fernando Souza',
    billing: 'atrasado',
    billingAmountCents: 120_000,
    billingNote: 'Atrasado (2 dias)',
    status: 'devolucao',
    battery: 24,
    kmWeek: 98,
    odometerKm: 8_940,
    panelPhoto: false,
    nextMaintenanceKm: 15_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-311',
    chargerDelivered: true,
    loyaltyWeeks: 22,
    depositPaid: 7,
    blocked: false,
  },
  {
    id: 'v3',
    model: 'GWM Ora 03',
    plate: 'KNK-4B56',
    driver: '',
    billing: 'pago',
    billingAmountCents: 0,
    billingNote: 'Disponível',
    status: 'disponivel',
    battery: 100,
    kmWeek: 0,
    odometerKm: 3_120,
    panelPhoto: true,
    nextMaintenanceKm: 10_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-507',
    chargerDelivered: false,
    loyaltyWeeks: 0,
    depositPaid: 0,
    blocked: false,
  },
  {
    id: 'v4',
    model: 'BYD Seal',
    plate: 'EVX-7C89',
    driver: 'Maria Clara',
    billing: 'pago',
    billingAmountCents: 115_000,
    billingNote: 'Pago',
    status: 'locado',
    battery: 94,
    kmWeek: 1_140,
    odometerKm: 7_340,
    panelPhoto: true,
    nextMaintenanceKm: 12_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-118',
    chargerDelivered: true,
    loyaltyWeeks: 25,
    depositPaid: 9,
    blocked: false,
    paidVia: 'PIX',
  },
  {
    id: 'v5',
    model: 'Renault Kwid E-Tech',
    plate: 'KWD-2E34',
    driver: 'Amanda Costa',
    billing: 'atrasado',
    billingAmountCents: 80_000,
    billingNote: 'Atrasado (1 dia)',
    status: 'locado',
    battery: 88,
    kmWeek: 1_210,
    odometerKm: 15_220,
    panelPhoto: false,
    nextMaintenanceKm: 20_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-603',
    chargerDelivered: true,
    loyaltyWeeks: 12,
    depositPaid: 4,
    blocked: false,
  },
  {
    id: 'v6',
    model: 'BYD Dolphin Mini',
    plate: 'UBJ-6D92',
    driver: 'Carlos Eduardo',
    billing: 'pago',
    billingAmountCents: 65_000,
    billingNote: 'Recebido hoje, 10:15',
    status: 'locado',
    battery: 94,
    kmWeek: 1_950,
    odometerKm: 31_480,
    panelPhoto: true,
    nextMaintenanceKm: 40_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-924',
    chargerDelivered: true,
    loyaltyWeeks: 22,
    depositPaid: 6,
    blocked: false,
    paidVia: 'PIX',
  },
  {
    id: 'v7',
    model: 'GWM Ora 03',
    plate: 'KZN-2D44',
    driver: 'Lucas Ribeiro',
    billing: 'pago',
    billingAmountCents: 80_000,
    billingNote: 'Pago',
    status: 'locado',
    battery: 98,
    kmWeek: 640,
    odometerKm: 19_800,
    panelPhoto: true,
    nextMaintenanceKm: 25_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-402',
    chargerDelivered: true,
    loyaltyWeeks: 25,
    depositPaid: 9,
    blocked: false,
    paidVia: 'PIX',
  },
  {
    id: 'v8',
    model: 'BYD Dolphin Mini',
    plate: 'LKC-8F72',
    driver: 'Ricardo M.',
    billing: 'pago',
    billingAmountCents: 115_000,
    billingNote: 'Pago',
    status: 'locado',
    battery: 94,
    kmWeek: 1_180,
    odometerKm: 12_880,
    panelPhoto: false,
    nextMaintenanceKm: 20_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-856',
    chargerDelivered: true,
    loyaltyWeeks: 20,
    depositPaid: 7,
    blocked: false,
    paidVia: 'PIX',
  },
  {
    id: 'v9',
    model: 'BYD Dolphin Mini',
    plate: 'BYD-0K92',
    driver: 'Diego Rocha',
    billing: 'pendente',
    billingAmountCents: 145_000,
    billingNote: 'Vence hoje, 18:00',
    status: 'locado',
    battery: 96,
    kmWeek: 1_310,
    odometerKm: 22_890,
    panelPhoto: false,
    nextMaintenanceKm: 30_000,
    chargerOk: false,
    chargerSerial: 'EV-CH-220V-119',
    chargerDelivered: true,
    loyaltyWeeks: 9,
    depositPaid: 3,
    blocked: false,
  },
  {
    id: 'v10',
    model: 'BYD Dolphin Mini',
    plate: 'KZA-3F21',
    driver: 'Bianca Nunes',
    billing: 'pago',
    billingAmountCents: 115_000,
    billingNote: 'Pago',
    status: 'locado',
    battery: 100,
    kmWeek: 1_020,
    odometerKm: 6_150,
    panelPhoto: true,
    nextMaintenanceKm: 15_000,
    chargerOk: true,
    chargerSerial: 'EV-CH-220V-925',
    chargerDelivered: true,
    loyaltyWeeks: 25,
    depositPaid: 8,
    blocked: false,
    paidVia: 'Cartão',
  },
];

/* ==========================================================================
   Faturas / fechamento semanal
   ========================================================================== */

export interface BillingSummary {
  readonly totalVehicles: number;
  readonly billedCents: number;
  readonly paidCents: number;
  readonly openCents: number;
  readonly paidCount: number;
  readonly openCount: number;
  readonly openVehicles: readonly DemoVehicle[];
  readonly overdueVehicles: readonly DemoVehicle[];
  readonly pendingVehicles: readonly DemoVehicle[];
  readonly paidPercent: number;
  readonly photosReceived: number;
  readonly photosPending: number;
  readonly batteryAverage: number;
  readonly loyaltyEligible: number;
  readonly depositPaidTotal: number;
  readonly depositSlots: number;
  readonly depositPaidAverage: number;
  readonly blockedCount: number;
  readonly revenueCents: number;
  readonly costCents: number;
  readonly netCents: number;
}

/** Custo operacional semanal estimado por veículo (energia, rastreio, manutenção). */
export const WEEKLY_COST_PER_VEHICLE_CENTS = 11_500;

/** Consolida os indicadores da semana a partir da frota fictícia. */
export function summarizeFleet(vehicles: readonly DemoVehicle[] = DEMO_VEHICLES): BillingSummary {
  const billable = vehicles.filter((vehicle) => vehicle.billingAmountCents > 0);
  const billedCents = billable.reduce((total, vehicle) => total + vehicle.billingAmountCents, 0);
  const paidVehicles = billable.filter((vehicle) => vehicle.billing === 'pago');
  const openVehicles = billable.filter((vehicle) => vehicle.billing !== 'pago');
  const overdueVehicles = billable.filter((vehicle) => vehicle.billing === 'atrasado');
  const pendingVehicles = billable.filter((vehicle) => vehicle.billing === 'pendente');
  const paidCents = paidVehicles.reduce((total, vehicle) => total + vehicle.billingAmountCents, 0);
  const depositPaidTotal = vehicles.reduce((total, vehicle) => total + vehicle.depositPaid, 0);
  const depositSlots = Math.max(1, vehicles.filter((vehicle) => vehicle.loyaltyWeeks > 0).length) * DEPOSIT_INSTALLMENTS;
  const batteryAverage = vehicles.length
    ? Math.round(vehicles.reduce((total, vehicle) => total + vehicle.battery, 0) / vehicles.length)
    : 0;
  const costCents = vehicles.filter((vehicle) => vehicle.status !== 'disponivel').length * WEEKLY_COST_PER_VEHICLE_CENTS;

  return {
    totalVehicles: vehicles.length,
    billedCents,
    paidCents,
    openCents: billedCents - paidCents,
    paidCount: paidVehicles.length,
    openCount: openVehicles.length,
    openVehicles,
    overdueVehicles,
    pendingVehicles,
    paidPercent: billedCents > 0 ? Math.round((paidCents / billedCents) * 100) : 0,
    photosReceived: vehicles.filter((vehicle) => vehicle.panelPhoto).length,
    photosPending: vehicles.filter((vehicle) => !vehicle.panelPhoto).length,
    batteryAverage,
    loyaltyEligible: vehicles.filter((vehicle) => vehicle.loyaltyWeeks >= 25).length,
    depositPaidTotal,
    depositSlots,
    depositPaidAverage: Math.round((depositPaidTotal / depositSlots) * 100),
    blockedCount: vehicles.filter((vehicle) => vehicle.blocked).length,
    revenueCents: paidCents,
    costCents,
    netCents: paidCents - costCents,
  };
}

/* ==========================================================================
   Conversas WhatsApp
   ========================================================================== */

export interface DemoMessage {
  readonly id: string;
  readonly from: 'assistant' | 'driver';
  readonly text: string;
  readonly time: string;
}

export type ThreadActionKind =
  | 'reminder'
  | 'pix_confirm'
  | 'photo_request'
  | 'loyalty'
  | 'message'
  | 'weekly_charge'
  | 'send_now';

export interface DemoThread {
  readonly id: string;
  readonly driver: string;
  readonly vehicle: string;
  readonly plate: string;
  readonly title: string;
  readonly meta: string;
  readonly state: string;
  readonly tone: 'ok' | 'info' | 'warn';
  readonly unread?: boolean;
  readonly actionLabel: string;
  readonly actionKind: ThreadActionKind;
  readonly templateId?: string;
  readonly messages: readonly DemoMessage[];
}

export const DEMO_THREADS: readonly DemoThread[] = [
  {
    id: 't-fernando',
    driver: 'Fernando Souza',
    vehicle: 'Volvo EX30',
    plate: 'XYZ-9A88',
    title: 'Comprovante PIX validado',
    meta: 'R$ 650,00 • Pago via PIX',
    state: 'Confirmação enviada',
    tone: 'ok',
    actionLabel: 'Confirmar recebimento de PIX',
    actionKind: 'pix_confirm',
    templateId: 'tpl-pix',
    messages: [
      { id: 'm1', from: 'driver', text: 'Enviei o PIX agora, segue o comprovante.', time: '10:12' },
      { id: 'm2', from: 'assistant', text: 'Recebido! Validando o comprovante por aqui.', time: '10:13' },
      { id: 'm3', from: 'assistant', text: 'Obrigado, comprovante recebido e veículo desbloqueado.', time: '10:15' },
    ],
  },
  {
    id: 't-amanda',
    driver: 'Amanda Costa',
    vehicle: 'Renault Kwid E-Tech',
    plate: 'KWD-2E34',
    title: 'Lembrete de Cobrança',
    meta: 'Fechamento semanal pendente - R$ 800,00',
    state: 'Aguardando envio',
    tone: 'warn',
    unread: true,
    actionLabel: 'Enviar Lembrete',
    actionKind: 'reminder',
    templateId: 'tpl-cobranca',
    messages: [
      { id: 'm1', from: 'assistant', text: 'Olá Amanda, seu fechamento semanal está pendente no valor de R$ 800,00. Posso enviar o PIX?', time: '09:00' },
      { id: 'm2', from: 'driver', text: 'Oi! Ainda não consegui pagar, me envia o código por favor.', time: '09:42' },
    ],
  },
  {
    id: 't-ricardo',
    driver: 'Ricardo M.',
    vehicle: 'BYD Dolphin',
    plate: 'LKC-8F72',
    title: 'Foto do Painel',
    meta: 'Aguardando foto do painel • 1.180 km',
    state: 'Leitura IA pendente',
    tone: 'info',
    actionLabel: 'Solicitar foto do painel',
    actionKind: 'photo_request',
    templateId: 'tpl-painel',
    messages: [
      { id: 'm1', from: 'assistant', text: 'Oi Ricardo! Pode enviar a foto do painel com o carro ligado?', time: '10:02' },
      { id: 'm2', from: 'driver', text: 'Estou enviando a foto do painel agora...', time: '10:04' },
    ],
  },
  {
    id: 't-joao',
    driver: 'João Silva',
    vehicle: 'BYD Dolphin',
    plate: 'ABC-1D23',
    title: 'Aviso 26ª Semana Grátis',
    meta: '25/25 semanas em dia • elegível',
    state: 'Pronto para liberar',
    tone: 'ok',
    actionLabel: 'Avisar 26ª semana grátis',
    actionKind: 'loyalty',
    templateId: 'tpl-fidelidade',
    messages: [
      { id: 'm1', from: 'assistant', text: 'Parabéns, João! Você completou 25 semanas em dia. Sua 26ª semana é grátis!', time: '08:30' },
      { id: 'm2', from: 'driver', text: 'Que notícia boa! Muito obrigado.', time: '08:35' },
    ],
  },
  {
    id: 't-carlos',
    driver: 'Carlos Eduardo',
    vehicle: 'BYD Dolphin Mini',
    plate: 'UBJ-6D92',
    title: 'Cobrança Semanal',
    meta: 'R$ 650,00 • Pago via PIX',
    state: 'Pagamento confirmado',
    tone: 'ok',
    actionLabel: 'Confirmar recebimento de PIX',
    actionKind: 'pix_confirm',
    templateId: 'tpl-pix',
    messages: [
      { id: 'm1', from: 'assistant', text: 'Olá Carlos, o fechamento do veículo UBJ-6D92 vence hoje às 18h. Valor: R$ 650,00.', time: '09:00' },
      { id: 'm2', from: 'driver', text: 'Pago! Segue o comprovante.', time: '10:14' },
      { id: 'm3', from: 'assistant', text: 'Pagamento confirmado. Obrigado!', time: '10:15' },
    ],
  },
  {
    id: 't-maria',
    driver: 'Maria Clara',
    vehicle: 'BYD Seal',
    plate: 'EVX-7C89',
    title: 'Fechamento semanal',
    meta: 'R$ 1.150,00 • Pago',
    state: 'Em dia',
    tone: 'ok',
    actionLabel: 'Enviar mensagem',
    actionKind: 'message',
    templateId: 'tpl-cobranca',
    messages: [
      { id: 'm1', from: 'assistant', text: 'Oi Maria! Seu fechamento semanal está em dia. Bom fim de semana!', time: '09:10' },
      { id: 'm2', from: 'driver', text: 'Obrigada!', time: '09:12' },
    ],
  },
];

/* ==========================================================================
   Modelos de mensagem
   ========================================================================== */

export interface MessageTemplate {
  readonly id: string;
  readonly name: string;
  readonly content: string;
}

export const DEMO_TEMPLATES: readonly MessageTemplate[] = [
  {
    id: 'tpl-cobranca',
    name: 'Cobrança Semanal (Sábado)',
    content:
      'Olá {{nome_motorista}}, o fechamento do veículo {{placa}} vence hoje às 18h. Valor: {{valor_pix}}. Envie o comprovante por aqui!',
  },
  {
    id: 'tpl-painel',
    name: 'Lembrete Foto do Painel',
    content:
      'Olá {{nome_motorista}}, precisamos da foto do painel do veículo {{placa}} com o carro ligado, mostrando km e bateria. Envie por aqui!',
  },
  {
    id: 'tpl-fidelidade',
    name: 'Aviso 26ª Semana Grátis',
    content:
      'Parabéns, {{nome_motorista}}! Você completou 25 semanas em dia com o {{placa}}. A sua 26ª semana é grátis!',
  },
  {
    id: 'tpl-pix',
    name: 'Confirmação de Pagamento PIX',
    content:
      'Recebemos o PIX de {{valor_pix}} referente ao veículo {{placa}}. Tudo certo para continuar rodando!',
  },
];

/* ==========================================================================
   Configurações operacionais
   ========================================================================== */

export interface OperationalSettings {
  readonly depositValueCents: number;
  readonly depositMethods: string;
  readonly freeWeekAfterWeeks: number;
  readonly loyaltyEnabled: boolean;
  readonly weeklyReminder: boolean;
  readonly closingDay: string;
  readonly closingTime: string;
}

export const DEFAULT_SETTINGS: OperationalSettings = {
  depositValueCents: DEPOSIT_TOTAL_CENTS,
  depositMethods: 'PIX ou Cartão de crédito',
  freeWeekAfterWeeks: 25,
  loyaltyEnabled: true,
  weeklyReminder: true,
  closingDay: 'sábado',
  closingTime: '18:00',
};

/* ==========================================================================
   Sinistros / Central de Sinistros
   ========================================================================== */

export interface DemoIncident {
  readonly id: string;
  readonly protocol: string;
  readonly vehicleId: string;
  readonly plate: string;
  readonly driver: string;
  readonly type: 'sinistro' | 'manutencao';
  readonly description: string;
  readonly status: 'aberto' | 'em análise' | 'concluído';
  readonly date: string;
  readonly gps: boolean;
  readonly photos: number;
  readonly bulletin: boolean;
}

export const DEMO_INCIDENTS: readonly DemoIncident[] = [
  {
    id: 'inc-1',
    protocol: 'PROT-2026-0241',
    vehicleId: 'v6',
    plate: 'UBJ-6D92',
    driver: 'Carlos Eduardo',
    type: 'sinistro',
    description: 'Colisão leve na traseira em manobra no estacionamento.',
    status: 'em análise',
    date: '24/12 14:20',
    gps: true,
    photos: 4,
    bulletin: true,
  },
];

/* ==========================================================================
   Atividade recente
   ========================================================================== */

export interface DemoActivity {
  readonly id: string;
  readonly time: string;
  readonly tone: 'ok' | 'info' | 'warn';
  readonly text: string;
}

export const RECENT_ACTIVITY: readonly DemoActivity[] = [
  {
    id: 'a1',
    time: 'há 4 min',
    tone: 'ok',
    text: 'PIX de R$ 650,00 confirmado · Carlos Eduardo · UBJ-6D92',
  },
  {
    id: 'a2',
    time: 'há 18 min',
    tone: 'info',
    text: 'Vistoria do painel lida pela IA: 42.350 km · bateria 88% · ABC-1D23',
  },
  {
    id: 'a3',
    time: 'há 42 min',
    tone: 'warn',
    text: 'Cobrança de sábado sem resposta · Fernando Souza · XYZ-9A88',
  },
  {
    id: 'a4',
    time: 'há 1 h',
    tone: 'ok',
    text: 'Lembrete de quinta entregue a 9 motoristas',
  },
];
