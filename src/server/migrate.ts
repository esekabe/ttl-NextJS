import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { createClient } from '@libsql/client';

// Aplica las migraciones de prisma/migrations a la base SQLite sin usar los binarios de Prisma.
// Registra cada una en _prisma_migrations con el mismo formato que `prisma migrate deploy`,
// así ambos métodos son intercambiables. Lo usan el arranque de la app, las pruebas y
// `npm run db:migrate:sqlite`.
export async function applyMigrations(
  url: string,
  migrationsDir = path.join(process.cwd(), 'prisma', 'migrations'),
): Promise<string[]> {
  // Crea la carpeta del archivo si no existe (por ejemplo, prisma/ en una instalación limpia).
  const file = url.replace(/^file:/, '');
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });

  const db = createClient({ url });
  try {
    await db.execute(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "checksum" TEXT NOT NULL,
      "finished_at" DATETIME,
      "migration_name" TEXT NOT NULL,
      "logs" TEXT,
      "rolled_back_at" DATETIME,
      "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
      "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
    )`);
    const appliedRows = await db.execute(
      'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL',
    );
    const applied = new Set(appliedRows.rows.map((row) => String(row.migration_name)));
    const names = fs
      .readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    const done: string[] = [];
    for (const name of names) {
      if (applied.has(name)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, name, 'migration.sql'), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const now = Date.now();
      await db.executeMultiple(`BEGIN;\n${sql}\nCOMMIT;`).catch(async (error: unknown) => {
        await db.execute('ROLLBACK').catch(() => undefined);
        throw new Error(`Falló la migración ${name}: ${(error as Error).message}`);
      });
      await db.execute({
        sql: 'INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, started_at, applied_steps_count) VALUES (?, ?, ?, ?, ?, 1)',
        args: [randomUUID(), checksum, now, name, now],
      });
      done.push(name);
    }
    return done;
  } finally {
    db.close();
  }
}
