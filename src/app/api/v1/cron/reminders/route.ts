import { timingSafeEqual } from 'node:crypto';

import { NextResponse, type NextRequest } from 'next/server';

import { errorResponse } from '@/server/http';
import { runReminders } from '@/server/reminders';

// Ejecuta los recordatorios de actividades. Para plataformas serverless (Vercel Cron, Cloud Scheduler).
// Con `npm start` no hace falta: instrumentation.ts los corre cada 5 minutos.
async function handle(req: NextRequest): Promise<Response> {
  try {
    const secret = process.env.CRON_SECRET;
    const given = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
    const ok = !!secret && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
    if (!ok) return NextResponse.json({ statusCode: 401, message: 'No autorizado.', error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json(await runReminders(new Date()));
  } catch (error) {
    return errorResponse(error);
  }
}

export const GET = handle;
export const POST = handle;
