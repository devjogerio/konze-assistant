import { describe, expect, it } from 'vitest';

import { signSession, verifySession } from './session';

const secret = 'minha-chave-secreta-com-mais-de-32-karacteres-para-teste';

describe('signSession / verifySession', () => {
  it('assina e verifica um payload de sessão', () => {
    const token = signSession(
      { sub: 'uuid-do-usuario', email: 'ana@konze.com.br', role: 'admin' },
      secret,
      480,
    );
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);

    const payload = verifySession(token, secret);
    expect(payload).toMatchObject({
      sub: 'uuid-do-usuario',
      email: 'ana@konze.com.br',
      role: 'admin',
    });
    expect(typeof payload!.iat).toBe('number');
    expect(typeof payload!.exp).toBe('number');
    expect(payload!.exp).toBeGreaterThan(payload!.iat);
  });

  it('rejeita token com segredo errado', () => {
    const token = signSession({ sub: '1', email: 'a@b.com', role: 'operator' }, secret, 480);
    expect(verifySession(token, 'outra-chave-qualquer')).toBeNull();
  });

  it('rejeita token expirado', () => {
    const token = signSession({ sub: '1', email: 'a@b.com', role: 'operator' }, secret, -1);
    expect(verifySession(token, secret)).toBeNull();
  });

  it('rejeita token malformado', () => {
    expect(verifySession('nao-e-um-token', secret)).toBeNull();
    expect(verifySession('a.b', secret)).toBeNull();
    expect(verifySession('', secret)).toBeNull();
  });
});
