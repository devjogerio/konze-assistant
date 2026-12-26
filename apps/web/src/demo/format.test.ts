import { describe, expect, it } from 'vitest';

import {
  BILLING_LABEL,
  INVOICE_LABEL,
  STATUS_LABEL,
  excessKm,
  formatBRL,
  formatCentsInput,
  formatKm,
  formatKmNumber,
  formatPercent,
  initials,
  invoiceBadge,
  nextSaturdayLabel,
  nowTimeLabel,
  parseBRLToCents,
  shortName,
  todayShortLabel,
  vehicleHeadline,
  vehicleSubline,
} from './format';
import { DEMO_VEHICLES, type DemoVehicle } from './data';

const plain = (value: string): string => value.replace(/\u00a0/g, ' ');

function findVehicle(id: string): DemoVehicle {
  const vehicle = DEMO_VEHICLES.find((item) => item.id === id);
  if (!vehicle) throw new Error(`Veículo de teste ausente: ${id}`);
  return vehicle;
}

describe('format', () => {
  it('formata valores em reais e permite edição decimal', () => {
    expect(plain(formatBRL(150_000))).toBe('R$ 1.500,00');
    expect(plain(formatBRL(65_000))).toBe('R$ 650,00');
    expect(formatCentsInput(150_000)).toBe('1500,00');
    expect(formatCentsInput(88)).toBe('0,88');
  });

  it('converte texto em reais para centavos nos formatos brasileiro e decimal', () => {
    expect(parseBRLToCents('1.500,00')).toBe(150_000);
    expect(parseBRLToCents('R$ 650,00')).toBe(65_000);
    expect(parseBRLToCents('1500.00')).toBe(150_000);
    expect(parseBRLToCents('800')).toBe(80_000);
    expect(parseBRLToCents('0,88')).toBe(88);
    expect(Number.isNaN(parseBRLToCents(''))).toBe(true);
    expect(Number.isNaN(parseBRLToCents('abc'))).toBe(true);
  });

  it('formata quilometragem, percentual e rótulos de situação', () => {
    expect(formatKm(1_800)).toBe('1.800 km');
    expect(formatKmNumber(42_350)).toBe('42.350');
    expect(formatPercent(63.7)).toBe('64%');
    expect(BILLING_LABEL).toEqual({ pago: 'Em dia', pendente: 'Pendente', atrasado: 'Atrasado' });
    expect(INVOICE_LABEL).toEqual({ pago: 'Pago', pendente: 'Pendente', atrasado: 'Atrasado' });
    expect(STATUS_LABEL).toEqual({
      locado: 'Em locação',
      devolucao: 'Devolução hoje',
      disponivel: 'Pronto para locar',
    });
  });

  it('monta badge da fatura, linha de saúde e sublinha do card da frota', () => {
    const pago = findVehicle('v1');
    const atrasado = findVehicle('v2');
    const disponivel = findVehicle('v3');

    expect(invoiceBadge(pago)).toBe('Pago (PIX)');
    expect(invoiceBadge(atrasado)).toBe('Atrasado');
    expect(invoiceBadge(disponivel)).toBe('Pago');

    expect(vehicleHeadline(pago)).toBe('Em dia • 88% bat.');
    expect(vehicleHeadline(atrasado)).toBe('Pendente • 24% bat.');
    expect(vehicleHeadline(disponivel)).toBe('Disponível • 100%');
    expect(vehicleHeadline({ ...pago, blocked: true })).toBe('Bloqueado • Em dia • 88% bat.');

    expect(vehicleSubline(pago)).toBe('Em locação - João Silva');
    expect(vehicleSubline(atrasado)).toBe('Devolução hoje - Fernando S.');
    expect(vehicleSubline(disponivel)).toBe('Pronto para locar');
    expect(vehicleSubline({ ...pago, driver: '' })).toBe('Em locação');
  });

  it('abrevia nomes e calcula iniciais', () => {
    expect(shortName('Fernando Souza')).toBe('Fernando S.');
    expect(shortName('Ricardo M.')).toBe('Ricardo M.');
    expect(shortName('Maria Clara Nunes')).toBe('Maria N.');
    expect(shortName('  Ana  ')).toBe('Ana');
    expect(initials('João Silva')).toBe('JS');
    expect(initials('Maria')).toBe('M');
    expect(initials('   ')).toBe('K');
  });

  it('calcula o excedente semanal sobre a franquia de 1.800 km', () => {
    expect(excessKm(1_950)).toEqual({ km: 150, cents: 13_200 });
    expect(excessKm(1_800)).toEqual({ km: 0, cents: 0 });
    expect(excessKm(1_140)).toEqual({ km: 0, cents: 0 });
  });

  it('gera rótulos de data e hora nos formatos curtos do app', () => {
    const saturday = nextSaturdayLabel(new Date(2026, 11, 25, 10, 0));
    expect(saturday).toMatch(/^Sáb, 26 de dez$/);
    expect(nextSaturdayLabel(new Date(2026, 11, 23, 9, 0))).toMatch(/^Sáb, 26 de dez$/);
    expect(nextSaturdayLabel(new Date(2026, 11, 26, 19, 0))).toMatch(/^Sáb, 02 de jan$/);
    expect(nowTimeLabel(new Date(2026, 11, 25, 9, 5))).toBe('09:05');
    expect(todayShortLabel(new Date(2026, 11, 25, 9, 5))).toBe('25/12');
  });
});
