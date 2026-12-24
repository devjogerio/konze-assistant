import { describe, expect, it } from 'vitest';

import { normalizePhone, toWhatsAppChatId } from './phone';
import { InvalidPhoneError } from './types';

describe('normalizePhone', () => {
  it('adiciona o código do Brasil para DDD + número', () => {
    expect(normalizePhone('(11) 99999-8888')).toBe('5511999998888');
    expect(normalizePhone('1133334444')).toBe('551133334444');
  });

  it('mantém E.164 já informado e remove formatação', () => {
    expect(normalizePhone('+55 11 99999-8888')).toBe('5511999998888');
    expect(normalizePhone('+1 (415) 555-2671')).toBe('14155552671');
  });

  it('rejeita telefone curto ou longo demais', () => {
    expect(() => normalizePhone('1234')).toThrow(InvalidPhoneError);
    expect(() => normalizePhone('1234567890123456')).toThrow(InvalidPhoneError);
  });

  it('monta o destinatário do WPPConnect', () => {
    expect(toWhatsAppChatId('11999998888')).toBe('5511999998888@c.us');
  });
});
