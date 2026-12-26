export interface RentalContractRules {
  readonly weeklyRentCents: number;
  /** Segue a convenção de Date.getDay(): 0 = domingo, ..., 6 = sábado. */
  readonly weeklyDueWeekday: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly securityDepositInstallments: number;
  readonly securityDepositInstallmentCents: number;
  readonly mileageAllowanceKm: number;
  readonly excessMileageCentsPerKm: number;
  readonly loyaltyRequiredOnTimeWeeks: number;
  readonly freeWeekNumber: number;
  readonly chargerReplacementCents: number;
}

/**
 * Valores iniciais extraídos da proposta comercial (22/12/2026).
 * Cada contrato guarda um snapshot dessas regras para permitir reajustes futuros.
 */
export const PROPOSAL_RENTAL_RULES: RentalContractRules = {
  weeklyRentCents: 115_000,
  weeklyDueWeekday: 6,
  securityDepositInstallments: 9,
  securityDepositInstallmentCents: 15_000,
  mileageAllowanceKm: 1_800,
  excessMileageCentsPerKm: 88,
  loyaltyRequiredOnTimeWeeks: 25,
  freeWeekNumber: 26,
  chargerReplacementCents: 150_000,
};

/** Pontos que precisam de confirmação no contrato real antes de entrar em produção. */
export const RULES_PENDING_VALIDATION: readonly string[] = [
  'Periodicidade da franquia de 1.800 km: semanal, mensal ou por ciclo do contrato.',
  'Critério de "em dia" para a fidelidade: horário limite, tolerância, pagamento parcial e caução.',
  'Tratamento de feriados e eventual antecipação/compensação do fechamento de sábado.',
  'Condições de devolução, avaria e reposição do carregador portátil 220V.',
  'Elegibilidade, horário e comprovação do protocolo de sinistro junto à Proteção Universo.',
  'Regras de reajuste, multa e devolução da caução ao final do contrato.',
];
