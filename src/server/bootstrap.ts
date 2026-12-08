import { databaseUrl, ensureRoles, prisma } from './db';
import { applyMigrations } from './migrate';
import { seedDemo } from './seed-data';

// Prepara la base al iniciar el servidor (lo llama instrumentation.ts):
// 1. Crea el archivo SQLite si no existe y aplica las migraciones pendientes (DB_AUTO_MIGRATE=false lo desactiva).
// 2. En desarrollo, si la base está vacía, carga los datos de demostración (DB_AUTO_SEED=false lo desactiva).
export async function ensureDatabase(): Promise<void> {
  if (process.env.DB_AUTO_MIGRATE !== 'false') {
    const applied = await applyMigrations(databaseUrl());
    if (applied.length > 0) console.log(`[ttl] Migraciones aplicadas: ${applied.join(', ')}`);
  }
  await ensureRoles();
  if (process.env.NODE_ENV !== 'production' && process.env.DB_AUTO_SEED !== 'false') {
    if ((await prisma.user.count()) === 0) {
      console.log('[ttl] Base vacía: cargando datos de demostración…');
      await seedDemo(prisma, (line) => console.log(`[ttl] ${line}`));
    }
  }
}
