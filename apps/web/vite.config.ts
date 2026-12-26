import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const webRoot = fileURLToPath(new URL('.', import.meta.url));
const fromWeb = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// GitHub Pages serve o site em /<repositorio>/; em dev o base padrão continua "/".
const base = process.env.VITE_BASE_PATH ?? '/';

export default defineConfig({
  root: webRoot,
  base,
  plugins: [react()],
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  resolve: {
    alias: {
      '@konze/core': fromWeb('../../packages/core/src/index.ts'),
      '@konze/contracts/ai': fromWeb('../../packages/contracts/src/ai.ts'),
      '@konze/contracts/whatsapp': fromWeb('../../packages/contracts/src/whatsapp.ts'),
      '@konze/contracts': fromWeb('../../packages/contracts/src/index.ts'),
      '@konze/database': fromWeb('../../packages/database/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    // Em dev o front chama /api e o Vite encaminha para a API local (mesma origem).
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
