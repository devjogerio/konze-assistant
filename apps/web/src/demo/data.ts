/** Dados fictícios do modo demonstração (GitHub Pages e prévia do app mobile). */
export const WEEKLY_AMOUNT_CENTS = 115_000;
export const KM_INCLUDED = 1_800;
export const EXTRA_KM_CENTS = 88;
export const DEPOSIT_INSTALLMENT_CENTS = 15_000;
export const DEPOSIT_INSTALLMENTS = 9;

export type BillingStatus = 'pago' | 'pendente' | 'atrasado';

export interface DemoVehicle {
  readonly id: string;
  readonly model: string;
  readonly plate: string;
  readonly driver: string;
  readonly billing: BillingStatus;
  readonly kmWeek: number;
  readonly panelPhoto: boolean;
  readonly battery: number;
  readonly chargerOk: boolean;
  readonly loyaltyWeeks: number;
  readonly depositPaid: number;
  readonly odometerKm: number;
  readonly nextMaintenanceKm: number;
}

export const DEMO_VEHICLES: readonly DemoVehicle[] = [
  {
    id: 'v1',
    model: 'Onix 1.0 LT',
    plate: 'KZA0A01',
    driver: 'Ana Prado',
    billing: 'pago',
    kmWeek: 1_240,
    panelPhoto: true,
    battery: 78,
    chargerOk: true,
    loyaltyWeeks: 26,
    depositPaid: 9,
    odometerKm: 45_320,
    nextMaintenanceKm: 55_000,
  },
  {
    id: 'v2',
    model: 'HB20 Comfort',
    plate: 'KZA0A02',
    driver: 'Bruno Tavares',
    billing: 'atrasado',
    kmWeek: 1_810,
    panelPhoto: true,
    battery: 64,
    chargerOk: true,
    loyaltyWeeks: 19,
    depositPaid: 6,
    odometerKm: 38_120,
    nextMaintenanceKm: 45_000,
  },
  {
    id: 'v3',
    model: 'Kwid Intense',
    plate: 'KZA0A03',
    driver: 'Carla Mendes',
    billing: 'pago',
    kmWeek: 990,
    panelPhoto: true,
    battery: 85,
    chargerOk: true,
    loyaltyWeeks: 25,
    depositPaid: 9,
    odometerKm: 21_980,
    nextMaintenanceKm: 30_000,
  },
  {
    id: 'v4',
    model: 'Argo Drive',
    plate: 'KZA0A04',
    driver: 'Diego Rocha',
    billing: 'pendente',
    kmWeek: 1_420,
    panelPhoto: true,
    battery: 71,
    chargerOk: true,
    loyaltyWeeks: 22,
    depositPaid: 8,
    odometerKm: 29_410,
    nextMaintenanceKm: 40_000,
  },
  {
    id: 'v5',
    model: 'Polo Track',
    plate: 'KZA0A05',
    driver: 'Elisa Moura',
    billing: 'pago',
    kmWeek: 1_750,
    panelPhoto: true,
    battery: 58,
    chargerOk: true,
    loyaltyWeeks: 14,
    depositPaid: 5,
    odometerKm: 12_760,
    nextMaintenanceKm: 20_000,
  },
  {
    id: 'v6',
    model: 'Mobi Like',
    plate: 'KZA0A06',
    driver: 'Fábio Nunes',
    billing: 'atrasado',
    kmWeek: 0,
    panelPhoto: false,
    battery: 41,
    chargerOk: true,
    loyaltyWeeks: 8,
    depositPaid: 3,
    odometerKm: 51_430,
    nextMaintenanceKm: 65_000,
  },
  {
    id: 'v7',
    model: 'Creta Action',
    plate: 'KZA0A07',
    driver: 'Gabriela Lima',
    billing: 'pago',
    kmWeek: 1_310,
    panelPhoto: true,
    battery: 90,
    chargerOk: true,
    loyaltyWeeks: 25,
    depositPaid: 9,
    odometerKm: 18_340,
    nextMaintenanceKm: 30_000,
  },
  {
    id: 'v8',
    model: 'Strada Endurance',
    plate: 'KZA0A08',
    driver: 'Heitor Salles',
    billing: 'pago',
    kmWeek: 0,
    panelPhoto: false,
    battery: 52,
    chargerOk: true,
    loyaltyWeeks: 11,
    depositPaid: 7,
    odometerKm: 34_890,
    nextMaintenanceKm: 40_000,
  },
  {
    id: 'v9',
    model: '208 Active',
    plate: 'KZA0A09',
    driver: 'Iara Fontes',
    billing: 'pago',
    kmWeek: 1_080,
    panelPhoto: true,
    battery: 69,
    chargerOk: false,
    loyaltyWeeks: 26,
    depositPaid: 9,
    odometerKm: 21_150,
    nextMaintenanceKm: 30_000,
  },
  {
    id: 'v10',
    model: 'Renegade Sport',
    plate: 'KZA0B10',
    driver: 'João Vitor',
    billing: 'pago',
    kmWeek: 1_690,
    panelPhoto: true,
    battery: 74,
    chargerOk: true,
    loyaltyWeeks: 6,
    depositPaid: 4,
    odometerKm: 19_750,
    nextMaintenanceKm: 20_000,
  },
];

export interface BillingSummary {
  readonly billedCents: number;
  readonly paidCents: number;
  readonly openCents: number;
  readonly paidCount: number;
  readonly openCount: number;
  readonly paidPercent: number;
  readonly photosReceived: number;
  readonly loyaltyEligible: number;
  readonly depositPaidAverage: number;
  readonly overdueVehicles: readonly DemoVehicle[];
}

/** Consolida os indicadores da semana a partir da frota fictícia. */
export function summarizeFleet(vehicles: readonly DemoVehicle[] = DEMO_VEHICLES): BillingSummary {
  const billedCents = vehicles.length * WEEKLY_AMOUNT_CENTS;
  const paidVehicles = vehicles.filter((vehicle) => vehicle.billing === 'pago');
  const overdueVehicles = vehicles.filter((vehicle) => vehicle.billing === 'atrasado');
  const paidCents = paidVehicles.length * WEEKLY_AMOUNT_CENTS;
  const depositPaidTotal = vehicles.reduce((total, vehicle) => total + vehicle.depositPaid, 0);
  const depositSlots = vehicles.length * DEPOSIT_INSTALLMENTS;

  return {
    billedCents,
    paidCents,
    openCents: billedCents - paidCents,
    paidCount: paidVehicles.length,
    openCount: vehicles.length - paidVehicles.length,
    paidPercent: Math.round((paidCents / billedCents) * 100),
    photosReceived: vehicles.filter((vehicle) => vehicle.panelPhoto).length,
    loyaltyEligible: vehicles.filter((vehicle) => vehicle.loyaltyWeeks >= 25).length,
    depositPaidAverage: Math.round((depositPaidTotal / depositSlots) * 100),
    overdueVehicles,
  };
}

export interface DemoMessage {
  readonly id: string;
  readonly from: 'assistant' | 'driver';
  readonly text: string;
  readonly time: string;
}

export interface DemoThread {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly tone: 'ok' | 'info' | 'warn';
  readonly unread?: boolean;
  readonly messages: readonly DemoMessage[];
}

export const DEMO_THREADS: readonly DemoThread[] = [
  {
    id: 'fechamento',
    title: 'Fechamento semanal',
    subtitle: 'Aviso de quinta e cobrança de sábado',
    badge: 'Automação ativa',
    tone: 'ok',
    unread: true,
    messages: [
      {
        id: 'm1',
        from: 'assistant',
        text: 'Bom dia! Passando para lembrar: o fechamento desta semana é sábado, 26/12, no valor de R$ 1.150,00. Posso te enviar o PIX?',
        time: '09:00',
      },
      {
        id: 'm2',
        from: 'driver',
        text: 'Bom dia! Pode enviar sim.',
        time: '09:04',
      },
      {
        id: 'm3',
        from: 'assistant',
        text: 'Perfeito. Envie o comprovante por aqui; a equipe Konze confere e dá a baixa.',
        time: '09:04',
      },
    ],
  },
  {
    id: 'painel',
    title: 'Foto do painel · KZA0A01',
    subtitle: 'Quilometragem e bateria',
    badge: 'OCR assistido',
    tone: 'info',
    messages: [
      {
        id: 'm1',
        from: 'assistant',
        text: 'Oi, Ana! Envie a foto do painel com o carro ligado, mostrando km total e bateria.',
        time: '09:12',
      },
      {
        id: 'm2',
        from: 'driver',
        text: '[foto do painel] 45.320 km · bateria 78%',
        time: '09:21',
      },
      {
        id: 'm3',
        from: 'assistant',
        text: 'Leitura registrada: 45.320 km e bateria em 78%. Obrigado!',
        time: '09:21',
      },
    ],
  },
  {
    id: 'pix',
    title: 'Comprovante PIX · KZA0A04',
    subtitle: 'Conciliação assistida',
    badge: 'Revisão humana',
    tone: 'warn',
    unread: true,
    messages: [
      {
        id: 'm1',
        from: 'driver',
        text: '[comprovante PIX] R$ 1.150,00 · Diego Rocha',
        time: '09:32',
      },
      {
        id: 'm2',
        from: 'assistant',
        text: 'Recebi o comprovante de R$ 1.150,00. Status: em conferência pela equipe Konze antes da baixa.',
        time: '09:32',
      },
    ],
  },
  {
    id: 'sinistro',
    title: 'Sinistro · KZA0A08',
    subtitle: 'Fluxo de urgência 24h',
    badge: 'Urgência',
    tone: 'warn',
    messages: [
      {
        id: 'm1',
        from: 'driver',
        text: 'Bati o carro agora na avenida principal.',
        time: '10:05',
      },
      {
        id: 'm2',
        from: 'assistant',
        text: 'Acione a Universo pelo 0800 222 8000 e informe a matrícula 1641362. Envie sua localização (GPS) e fotos. Já avisei o gestor.',
        time: '10:05',
      },
    ],
  },
];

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
    text: 'PIX de R$ 1.150,00 aguardando conferência · KZA0A04',
  },
  { id: 'a2', time: 'há 18 min', tone: 'info', text: 'Foto do painel lida: 45.320 km · KZA0A01' },
  { id: 'a3', time: 'há 42 min', tone: 'warn', text: 'Cobrança de sábado sem resposta · KZA0A02' },
  { id: 'a4', time: 'há 1 h', tone: 'ok', text: 'Lembrete de quinta entregue a 9 motoristas' },
];
