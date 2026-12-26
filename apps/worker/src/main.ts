import { JOB_CATALOG } from './jobs/catalog';

/**
 * Esqueleto do worker. A conexão BullMQ/Redis e os handlers entram na Fase 2,
 * depois que os casos de uso correspondentes existirem em @konze/core.
 */
function main(): void {
  console.log(`Konze worker: ${JOB_CATALOG.length} jobs planejados (BullMQ entra na Fase 2).`);
  for (const job of JOB_CATALOG) {
    console.log(`- ${job.name} | ${job.cron} (${job.timezone}) | ${job.phase}`);
  }
}

main();
