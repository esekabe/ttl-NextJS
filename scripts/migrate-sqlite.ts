import 'dotenv/config';

import { applyMigrations } from '../src/server/migrate';

// Aplica las migraciones sin los binarios de Prisma (alternativa a `prisma migrate deploy`).
// Uso: npm run db:migrate:sqlite   (o: npx tsx scripts/migrate-sqlite.ts file:./otra.db)
const url = process.argv[2] ?? process.env.DATABASE_URL ?? 'file:./prisma/dev.db';

applyMigrations(url)
  .then((done) => console.log(done.length ? `Migraciones aplicadas en ${url}: ${done.join(', ')}` : `La base ${url} ya está al día.`))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
