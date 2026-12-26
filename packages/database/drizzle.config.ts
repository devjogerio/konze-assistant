import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'drizzle-kit';

const packageDir = fileURLToPath(new URL('.', import.meta.url));
const rootDir = resolve(packageDir, '../..');
const envPath = resolve(rootDir, '.env');

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL não definida. Copie .env.example para .env na raiz do projeto.');
}

export default defineConfig({
  schema: './packages/database/src/schema/index.ts',
  out: './packages/database/drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
