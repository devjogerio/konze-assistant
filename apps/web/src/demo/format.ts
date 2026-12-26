import {
  EXTRA_KM_CENTS,
  KM_INCLUDED,
  type BillingStatus,
  type DemoVehicle,
  type PaymentMethod,
  type VehicleStatus,
} from './data';

const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numberFormatter = new Intl.NumberFormat('pt-BR');

export const formatBRL = (cents: number): string => brlFormatter.format(cents / 100);

/** Formata centavos como número decimal editável ("1500,00"). */
export const formatCentsInput = (cents: number): string => (cents / 100).toFixed(2).replace('.', ',');

/** Converte texto em reais ("1.500,00" ou "1500.00") para centavos; inválido vira NaN. */
export function parseBRLToCents(input: string): number {
  const cleaned = input.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return Number.NaN;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized: string;
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && (cleaned.length - lastDot - 1) <= 2) {
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/[.,]/g, '');
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return Number.NaN;
  return Math.round(value * 100);
}

export const formatKm = (km: number): string => `${numberFormatter.format(km)} km`;

export const formatKmNumber = (km: number): string => numberFormatter.format(km);

export const formatPercent = (value: number): string => `${Math.round(value)}%`;

/** Situação da saúde de pagamento do veículo (usada nos cartões da frota). */
export const BILLING_LABEL: Record<BillingStatus, string> = {
  pago: 'Em dia',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
};

/** Situação da fatura (usada em cobranças e detalhes). */
export const INVOICE_LABEL: Record<BillingStatus, string> = {
  pago: 'Pago',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
};

export const STATUS_LABEL: Record<VehicleStatus, string> = {
  locado: 'Em locação',
  devolucao: 'Devolução hoje',
  disponivel: 'Pronto para locar',
};

/** Badge da fatura: "Pago (PIX)" quando pago com método registrado. */
export function invoiceBadge(vehicle: DemoVehicle): string {
  if (vehicle.billing === 'pago' && vehicle.paidVia) {
    return `Pago (${vehicle.paidVia === 'PIX' ? 'PIX' : vehicle.paidVia})`;
  }
  return INVOICE_LABEL[vehicle.billing];
}

/** Linha de saúde do card da frota: "Em dia • 88% bat.", "Pendente • 24% bat." ou "Disponível • 100%". */
export function vehicleHeadline(vehicle: DemoVehicle): string {
  const available = vehicle.status === 'disponivel';
  const status = available
    ? 'Disponível'
    : vehicle.billing === 'atrasado'
      ? 'Pendente'
      : BILLING_LABEL[vehicle.billing];
  const base = available ? `${status} • ${vehicle.battery}%` : `${status} • ${vehicle.battery}% bat.`;
  return vehicle.blocked ? `Bloqueado • ${base}` : base;
}

/** Linha de operação do card da frota: "Em locação - João Silva". */
export function vehicleSubline(vehicle: DemoVehicle): string {
  if (vehicle.status === 'disponivel') return STATUS_LABEL.disponivel;
  if (vehicle.status === 'devolucao') {
    return vehicle.driver ? `Devolução hoje - ${shortName(vehicle.driver)}` : STATUS_LABEL.devolucao;
  }
  return vehicle.driver ? `Em locação - ${vehicle.driver}` : STATUS_LABEL.locado;
}

/** Abrevia o sobrenome para o card compacto ("Fernando Souza" → "Fernando S."). */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name.trim();
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  return `${first} ${last.charAt(0).toUpperCase()}.`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'K';
  const first = parts[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  Cartão: 'Cartão',
  Dinheiro: 'Dinheiro',
};

/** Excedente semanal sobre a franquia de 1.800 km (R$ 0,88/km). */
export function excessKm(kmWeek: number): { km: number; cents: number } {
  const km = Math.max(0, kmWeek - KM_INCLUDED);
  return { km, cents: km * EXTRA_KM_CENTS };
}

/** Data de fechamento (próximo sábado) no formato curto do chip do mockup. */
export function nextSaturdayLabel(now: Date = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = date.getDay();
  const delta = (6 - day + 7) % 7;
  date.setDate(date.getDate() + delta + (delta === 0 && now.getHours() >= 18 ? 7 : 0));
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date);
  const dayMonth = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
  const cleanWeekday = weekday.replace('.', '');
  const capitalized = cleanWeekday.charAt(0).toUpperCase() + cleanWeekday.slice(1);
  return `${capitalized}, ${dayMonth.replace('.', '')}`;
}

export function nowTimeLabel(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(now);
}

export function todayShortLabel(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(now);
}
