import { createHmac, timingSafeEqual } from 'node:crypto';

/** Conteúdo do token de sessão assinado. `sub` é o id do usuário no banco de dados. */
export interface SessionPayload {
  readonly sub: string;
  readonly email: string;
  readonly role: string;
  readonly iat: number;
  readonly exp: number;
}

function base64UrlEncode(input: ArrayBuffer | Buffer): string {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(text: string): Buffer {
  let normalized = text.replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }
  return Buffer.from(normalized, 'base64');
}

/** Assina um payload de sessão com HMAC-SHA256 usando AUTH_SECRET. */
export function signSession(
  payload: Omit<SessionPayload, 'iat' | 'exp'>,
  secret: string,
  ttlMinutes: number,
): string {
  const now = Math.floor(Date.now() / 1_000);
  const full: SessionPayload = { ...payload, iat: now, exp: now + ttlMinutes * 60 };
  const header = base64UrlEncode(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = base64UrlEncode(Buffer.from(JSON.stringify(full)));
  const signature = base64UrlEncode(
    createHmac('sha256', secret).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

/** Verifica assinatura e expiração do token; retorna null quando inválido ou expirado. */
export function verifySession(token: string, secret: string): SessionPayload | null {
  const [headerB64, bodyB64, signatureB64] = token.split('.');
  if (!headerB64 || !bodyB64 || !signatureB64) {
    return null;
  }
  try {
    const expected = base64UrlEncode(
      createHmac('sha256', secret).update(`${headerB64}.${bodyB64}`).digest(),
    );
    const actual = Buffer.from(signatureB64, 'base64url');
    const expectedBuf = Buffer.from(expected, 'base64url');
    if (actual.length !== expectedBuf.length || !timingSafeEqual(actual, expectedBuf)) {
      return null;
    }
    const payload: SessionPayload = JSON.parse(base64UrlDecode(bodyB64).toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1_000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
