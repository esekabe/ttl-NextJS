import { NextResponse } from 'next/server';

import { prisma } from '@/server/db';
import { route } from '@/server/http';

export const GET = route({ access: 'public' }, async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', database: 'up', timestamp: new Date().toISOString() };
  } catch {
    return NextResponse.json({ statusCode: 503, status: 'error', database: 'down' }, { status: 503 });
  }
});
