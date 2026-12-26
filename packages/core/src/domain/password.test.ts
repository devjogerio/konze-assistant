import { describe, expect, it } from 'vitest';

import { hashPassword, isStrongPassword, verifyPassword } from './password';

describe('hashPassword', () => {
  it('gera hash diferente a cada chamada para a mesma senha', async () => {
    const a = await hashPassword('SenhaMuitoForte123');
    const b = await hashPassword('SenhaMuitoForte123');
    expect(a).not.toBe(b);
    expect(a).toMatch(/^v1:/);
  });

  it('recusa senha menor que 12 caracteres', async () => {
    await expect(hashPassword('curta123')).rejects.toThrow();
  });

  it('verifica senha correta e rejeita a errada', async () => {
    const stored = await hashPassword('SenhaMuitoForte123');
    await expect(verifyPassword('SenhaMuitoForte123', stored)).resolves.toBe(true);
    await expect(verifyPassword('OutraSenhaMuitoForte123', stored)).resolves.toBe(false);
  });

  it('retorna false para hash em formato desconhecido', async () => {
    await expect(verifyPassword('qualquer', 'formato:estranho')).resolves.toBe(false);
  });
});

describe('isStrongPassword', () => {
  it('aceita senhas com 12 ou mais caracteres', () => {
    expect(isStrongPassword('SenhaMuitoForte123')).toBe(true);
  });

  it('rejeita senhas com menos de 12 caracteres', () => {
    expect(isStrongPassword('curta123')).toBe(false);
    expect(isStrongPassword('')).toBe(false);
  });
});
