import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** Parâmetros do scrypt: custo elevado para dificultar ataques de força bruta em senhas. */
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const COST = 16_384; // 2^14, custo padrão do scrypt e potência de dois
const VERSION = 'v1';

/** Senha mínima exigida pela política de segurança (§5 de docs/07-seguranca-e-lgpd.md). */
export const MIN_PASSWORD_LENGTH = 12;

/** Avalia apenas o comprimento mínimo; regras de senhas vazias ficam a cargo da camada de identidade. */
export function isStrongPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

/** Formato armazenado: `scrypt:v1:<salt base64url><hash base64url>`. O salt nunca é enviado ao cliente. */
export async function hashPassword(password: string): Promise<string> {
  if (!isStrongPassword(password)) {
    throw new Error('Senha não atende ao comprimento mínimo de 12 caracteres.');
  }
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_BYTES, { N: COST, maxmem: 64 * 1024 * 1024 });
  return `${VERSION}:${salt.toString('base64url')}:${derived.toString('base64url')}`;
}

/** Verifica uma senha contra um hash armazenado com comparação de tempo constante. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== VERSION) {
    return false;
  }
  const [, saltB64, hashB64] = parts;
  if (!saltB64 || !hashB64) {
    return false;
  }
  try {
    const salt = Buffer.from(saltB64, 'base64url');
    const expected = Buffer.from(hashB64, 'base64url');
    const derived = scryptSync(password, salt, KEY_BYTES, { N: COST, maxmem: 64 * 1024 * 1024 });
    if (derived.length !== expected.length) {
      return false;
    }
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Hash opaco usado quando o usuário ainda não definiu senha (ex.: importação externa). */
export const UNSET_PASSWORD_HASH = '!unset';

export function isPasswordUnset(stored: string): boolean {
  return stored === UNSET_PASSWORD_HASH || stored === '';
}
