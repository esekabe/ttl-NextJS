import 'dotenv/config';

import { prisma } from '../src/server/db';
import { seedDemo } from '../src/server/seed-data';

// Carga usuarios de prueba por rol y contenido de ejemplo (npm run db:seed). No corre en producción.
seedDemo(prisma)
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
