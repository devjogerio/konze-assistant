import { describe, expect, it } from 'vitest';

import { formatBRL, isValidCents, sumCents } from './money';

describe('money', () => {
  it('formata centavos em reais', () => {
    expect(formatBRL(115_000).replace(/\u00a0/g, ' ')).toBe('R$ 1.150,00');
    expect(formatBRL(88).replace(/\u00a0/g, ' ')).toBe('R$ 0,88');
  });

  it('soma valores em centavos sem arredondamento', () => {
    expect(sumCents(115_000, 15_000, 88)).toBe(130_088);
  });

  it('aceita somente inteiros não negativos', () => {
    expect(isValidCents(0)).toBe(true);
    expect(isValidCents(1_500)).toBe(true);
    expect(isValidCents(-1)).toBe(false);
    expect(isValidCents(10.5)).toBe(false);
  });
});
