#!/usr/bin/env node
/**
 * Executa comandos Python dentro do virtualenv de services/ai de forma idêntica
 * no Windows e no Linux/macOS. Use `--setup` para criar o venv e instalar as dependências.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serviceDir = fileURLToPath(new URL('../services/ai/', import.meta.url));
const isWindows = process.platform === 'win32';
const venvRelative = isWindows ? ['Scripts', 'python.exe'] : ['bin', 'python'];
const venvPython = resolve(serviceDir, '.venv', ...venvRelative);
const basePython = isWindows ? 'python' : 'python3';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: serviceDir,
    stdio: 'inherit',
    shell: false,
    ...options,
  });
  if (result.error) {
    console.error(`Falha ao executar ${command}: ${result.error.message}`);
    process.exit(1);
  }
  return result.status ?? 1;
}

function setup() {
  if (!existsSync(venvPython)) {
    const created = run(basePython, ['-m', 'venv', '.venv']);
    if (created !== 0) {
      return created;
    }
  }
  const upgraded = run(venvPython, ['-m', 'pip', 'install', '--upgrade', 'pip', '--quiet']);
  if (upgraded !== 0) {
    return upgraded;
  }
  return run(venvPython, ['-m', 'pip', 'install', '-e', '.[dev]', '--quiet']);
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--setup') {
    process.exit(setup());
  }
  if (args.length === 0) {
    console.error('Uso: node scripts/run-ai.mjs [--setup | <args para o python do venv>]');
    process.exit(1);
  }
  if (!existsSync(venvPython)) {
    console.error('Virtualenv ausente em services/ai/.venv. Rode primeiro: npm run ai:setup');
    process.exit(1);
  }
  process.exit(run(venvPython, args));
}

main();
