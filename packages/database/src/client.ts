import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema/index';

/** Cria a conexão e o cliente Drizzle usados pela API, worker e scripts. */
export function createDatabase(connectionString: string) {
  const client = postgres(connectionString, { max: 10 });
  const db = drizzle(client, { schema });

  return {
    db,
    client,
    close: async (): Promise<void> => {
      await client.end();
    },
  };
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
export type Database = DatabaseConnection['db'];
