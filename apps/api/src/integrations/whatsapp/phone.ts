import { InvalidPhoneError } from './types';

const NON_DIGITS = /\D/g;

/**
 * Normaliza telefone brasileiro para E.164 sem "+".
 * - 10/11 dígitos (DDD + número) recebem o código do país 55;
 * - 12 a 15 dígitos já são tratados como E.164.
 */
export function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(NON_DIGITS, '');
  // O prefixo "+" indica E.164 explícito e é preservado (ex.: +1 415 555 2671).
  if (trimmed.startsWith('+')) {
    if (digits.length >= 8 && digits.length <= 15) {
      return digits;
    }
    throw new InvalidPhoneError('Telefone E.164 inválido.');
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  if (digits.length >= 12 && digits.length <= 15) {
    return digits;
  }
  throw new InvalidPhoneError('Telefone inválido: informe DDD + número ou E.164 com país.');
}

/** Formato de destinatário usado pelo WPPConnect (ex.: 5511999999999@c.us). */
export function toWhatsAppChatId(raw: string): string {
  return `${normalizePhone(raw)}@c.us`;
}
