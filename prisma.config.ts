import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Configuración de Prisma 7 para la CLI (migraciones, seed, generate).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? 'file:./prisma/dev.db',
  },
});
