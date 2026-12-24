import { EXTRA_KM_CENTS, KM_INCLUDED, type BillingStatus } from './data';

const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numberFormatter = new Intl.NumberFormat('pt-BR');

export const formatBRL = (cents: number): string => brlFormatter.format(cents / 100);

export const formatKm = (km: number): string => `${numberFormatter.format(km)} km`;

export const BILLING_LABEL: Record<BillingStatus, string> = {
  pago: 'Em dia',
  pendente: 'Pendente',
  atrasado: 'Atrasado',
};

/** Excedente semanal sobre a franquia de 1.800 km (regra V-01/V-16 a confirmar no contrato). */
export function excessKm(kmWeek: number): { km: number; cents: number } {
  const km = Math.max(0, kmWeek - KM_INCLUDED);
  return { km, cents: km * EXTRA_KM_CENTS };
}
