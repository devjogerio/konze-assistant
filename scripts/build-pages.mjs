#!/usr/bin/env node
/**
 * Gera o build estático do painel para GitHub Pages em modo demonstração.
 * Define a base path conforme o nome do repositório e cria o fallback 404.html do SPA.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'konze-assistant';
const basePath = process.env.VITE_BASE_PATH ?? `/${repoName}/`;
const distDir = resolve(rootDir, 'apps/web/dist');
const viteBin = resolve(rootDir, 'node_modules/vite/bin/vite.js');

const build = spawnSync(
  process.execPath,
  [viteBin, 'build', '--config', 'apps/web/vite.config.ts'],
  {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DEMO_MODE: process.env.VITE_DEMO_MODE ?? 'true',
      VITE_BASE_PATH: basePath,
      VITE_REPO_URL:
        process.env.VITE_REPO_URL ??
        `https://github.com/${process.env.GITHUB_REPOSITORY ?? `devjogerio/${repoName}`}`,
    },
  },
);
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const indexFile = resolve(distDir, 'index.html');
if (!existsSync(indexFile)) {
  console.error('Build do painel não gerou apps/web/dist/index.html.');
  process.exit(1);
}
copyFileSync(indexFile, resolve(distDir, '404.html'));
// Rota /app com status 200: o Pages serviria 404.html, o que quebra previews de link.
mkdirSync(resolve(distDir, 'app'), { recursive: true });
copyFileSync(indexFile, resolve(distDir, 'app/index.html'));
writeFileSync(resolve(distDir, '.nojekyll'), '');
console.log(`GitHub Pages pronto em apps/web/dist (base ${basePath}, modo demonstração).`);
