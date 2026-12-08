import type { Prisma } from '@/generated/prisma/client';

import { prisma } from './db';
import { NotificationTopic } from './enums';
import { notifyUser } from './notifications';

const HOUR = 60 * 60 * 1000;

// Ventanas disjuntas: un registro entra en una sola. Así una inscripción hecha 1 hora antes
// recibe sólo el recordatorio de 2 horas, y no dos avisos seguidos.
const WINDOWS = {
  '24h': { from: 2 * HOUR, to: 24 * HOUR, label: 'menos de 24 horas' },
  '2h': { from: 0, to: 2 * HOUR, label: 'menos de 2 horas' },
} as const;

type Window = keyof typeof WINDOWS;

// Envía los recordatorios pendientes a la fecha indicada. Es idempotente:
// cada inscripción se marca al enviarse y nunca recibe el mismo aviso dos veces.
// Lo ejecuta instrumentation.ts cada 5 minutos, o POST /api/v1/cron/reminders en serverless.
export async function runReminders(now: Date): Promise<{ sent: number }> {
  let sent = 0;
  for (const window of Object.keys(WINDOWS) as Window[]) {
    sent += await sendWindow(now, window);
  }
  return { sent };
}

async function sendWindow(now: Date, window: Window): Promise<number> {
  const { from, to, label } = WINDOWS[window];
  const startsAt = { gt: new Date(now.getTime() + from), lte: new Date(now.getTime() + to) };
  const where: Prisma.EventRegistrationWhereInput =
    window === '24h' ? { remind24hSentAt: null, event: { startsAt } } : { remind2hSentAt: null, event: { startsAt } };

  const pending = await prisma.eventRegistration.findMany({
    where,
    select: { id: true, userId: true, event: { select: { title: true, time: true, place: true } } },
    take: 500,
  });

  let sent = 0;
  for (const registration of pending) {
    // Reclamo atómico: si otro proceso ya lo marcó, este UPDATE no afecta filas y se omite.
    const claim = await prisma.eventRegistration.updateMany({
      where: window === '24h' ? { id: registration.id, remind24hSentAt: null } : { id: registration.id, remind2hSentAt: null },
      data: window === '24h' ? { remind24hSentAt: now } : { remind2hSentAt: now },
    });
    if (claim.count === 0) continue;

    await notifyUser(
      registration.userId,
      NotificationTopic.EVENTS,
      `Recordatorio: ${registration.event.title}`,
      `Comienza en ${label}: ${registration.event.time} hs, ${registration.event.place}.`,
    );
    sent += 1;
  }
  return sent;
}
