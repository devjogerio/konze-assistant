import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Carrega o .env da raiz do projeto em dev (src) e em produção (bundle em apps/api/dist).
 * A lista cobre execução a partir da raiz, da pasta do app ou de dentro de src/config.
 */
export function loadRootEnv(): void {
  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(import.meta.dirname, '../../../../.env'),
    resolve(import.meta.dirname, '../../../.env'),
  ];
  const envPath = candidates.find((candidate) => existsSync(candidate));
  if (envPath) {
    process.loadEnvFile(envPath);
  }
}
