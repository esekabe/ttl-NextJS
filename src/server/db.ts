
import { PrismaLibSql } from '@prisma/adapter-libsql';

import { PrismaClient } from '@/generated/prisma/client';

import { RoleName } from './enums';

// Prisma 7 sin motor nativo: consultas compiladas en TypeScript + adaptador libSQL para el archivo SQLite.
// libSQL trae su binario como dependencia por plataforma (no necesita scripts de instalación ni compilar).
// timestampFormat 'unixepoch-ms' es el formato que usaba Prisma 6 (ttl-api), así el dev.db existente sirve tal cual.
function createClient(): PrismaClient {
  const adapter = new PrismaLibSql({ url: databaseUrl() }, { timestampFormat: 'unixepoch-ms' });
  return new PrismaClient({ adapter });
}

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL || 'file:./prisma/dev.db';
  if (!url.startsWith('file:')) {
    throw new Error('DATABASE_URL debe apuntar a un archivo SQLite, por ejemplo file:./prisma/dev.db.');
  }
  return url;
}

// Un solo cliente por proceso (en desarrollo, Next recarga módulos y crearía conexiones nuevas).
const globalForPrisma = globalThis as unknown as { ttlPrisma?: PrismaClient; ttlRolesReady?: Promise<void> };

export const prisma: PrismaClient = globalForPrisma.ttlPrisma ?? createClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.ttlPrisma = prisma;

// Garantiza que existan los seis roles (antes lo hacía PrismaService.onModuleInit).
export function ensureRoles(): Promise<void> {
  globalForPrisma.ttlRolesReady ??= (async () => {
    for (const name of Object.values(RoleName)) {
      await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    }
  })().catch((error: unknown) => {
    globalForPrisma.ttlRolesReady = undefined;
    throw error;
  });
  return globalForPrisma.ttlRolesReady;
}
