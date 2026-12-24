import { describe, expect, it } from 'vitest';

import { JOB_CATALOG } from './catalog';

describe('catálogo de jobs', () => {
  it('não possui nomes duplicados', () => {
    const names = JOB_CATALOG.map((job) => job.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('define expressão cron de 5 campos e timezone de São Paulo', () => {
    for (const job of JOB_CATALOG) {
      expect(job.cron.split(' ')).toHaveLength(5);
      expect(job.timezone).toBe('America/Sao_Paulo');
    }
  });
});
