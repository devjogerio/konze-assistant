import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const fromRoot = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@konze/core': fromRoot('./packages/core/src/index.ts'),
      '@konze/contracts': fromRoot('./packages/contracts/src/index.ts'),
      '@konze/database': fromRoot('./packages/database/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['apps/**/*.test.ts', 'packages/**/*.test.ts'],
  },
});
