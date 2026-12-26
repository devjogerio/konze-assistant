import { describe, expect, it } from 'vitest';

import { PROPOSAL_RENTAL_RULES, RULES_PENDING_VALIDATION } from './contract-rules';

describe('regras do contrato da proposta', () => {
  it('mantém os valores financeiros documentados na proposta', () => {
    const rules = PROPOSAL_RENTAL_RULES;

    expect(rules.weeklyRentCents).toBe(115_000);
    expect(rules.securityDepositInstallments).toBe(9);
    expect(rules.securityDepositInstallmentCents).toBe(15_000);
    expect(rules.securityDepositInstallments * rules.securityDepositInstallmentCents).toBe(135_000);
    expect(rules.excessMileageCentsPerKm).toBe(88);
    expect(rules.chargerReplacementCents).toBe(150_000);
  });

  it('define sábado como dia padrão de cobrança e a 26ª semana como grátis', () => {
    expect(PROPOSAL_RENTAL_RULES.weeklyDueWeekday).toBe(6);
    expect(PROPOSAL_RENTAL_RULES.loyaltyRequiredOnTimeWeeks).toBe(25);
    expect(PROPOSAL_RENTAL_RULES.freeWeekNumber).toBe(26);
    expect(PROPOSAL_RENTAL_RULES.mileageAllowanceKm).toBe(1_800);
  });

  it('explicita as pendências que não podem ser tratadas como regra fechada', () => {
    expect(RULES_PENDING_VALIDATION.length).toBeGreaterThanOrEqual(5);
  });
});
