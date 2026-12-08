import type { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import { prisma } from './db';
import { BadRequest, NotFound } from './errors';
import { NotificationTopic, PushPlatform } from './enums';
import { sendPush, type PushTarget } from './push';
import { pageOf, type BroadcastInput, type PaginationQuery, type RegisterDeviceInput } from './validation';

const PREFERENCE_BY_TOPIC: Record<NotificationTopic, 'events' | 'sermons' | 'news' | 'prayer'> = {
  EVENTS: 'events',
  SERMONS: 'sermons',
  NEWS: 'news',
  PRAYER: 'prayer',
};

const targetSelect = { token: true, platform: true, p256dh: true, auth: true } as const;

export async function registerDevice(userId: string, input: RegisterDeviceInput) {
  const isWeb = 'subscription' in input;
  const token = isWeb ? input.subscription.endpoint : input.token;
  const platform = input.platform as PushPlatform;
  const keys = isWeb ? { p256dh: input.subscription.keys.p256dh, auth: input.subscription.keys.auth } : { p256dh: null, auth: null };

  // Si el dispositivo cambió de cuenta, el token pasa al usuario actual.
  return prisma.pushToken.upsert({
    where: { token },
    create: { token, userId, platform, ...keys },
    update: { userId, platform, ...keys, lastSeenAt: new Date() },
    select: { id: true, platform: true, createdAt: true, lastSeenAt: true },
  });
}

export async function removeDevice(userId: string, token: string): Promise<void> {
  const result = await prisma.pushToken.deleteMany({ where: { token, userId } });
  if (result.count === 0) throw NotFound('Dispositivo no encontrado.');
}

export async function broadcast(actorId: string | null, input: BroadcastInput) {
  if (input.topic === NotificationTopic.PRAYER) {
    throw BadRequest('Las notificaciones de oración son individuales, no se difunden.');
  }
  const preference = PREFERENCE_BY_TOPIC[input.topic];
  const preferenceFilter: Prisma.NotificationPreferenceWhereInput = { [preference]: true };
  const targets = await prisma.pushToken.findMany({
    where: { user: { isActive: true, deletedAt: null, preferences: { is: preferenceFilter } } },
    select: targetSelect,
  });
  return deliver(actorId, input.topic, input.title, input.body, targets);
}

// Notificación individual (por ejemplo, actualización de una petición de oración).
// El cuerpo es genérico: nunca incluye el texto de la petición.
export async function notifyUser(userId: string, topic: NotificationTopic, title: string, body: string): Promise<void> {
  const preference = PREFERENCE_BY_TOPIC[topic];
  const user = await prisma.user.findFirst({
    where: { id: userId, isActive: true, deletedAt: null, preferences: { is: { [preference]: true } } },
    select: { pushTokens: { select: targetSelect } },
  });
  if (!user) return;
  await deliver(null, topic, title, body, user.pushTokens);
}

export function history(query: PaginationQuery) {
  return prisma.notificationLog.findMany({ orderBy: { createdAt: 'desc' }, ...pageOf(query) });
}

async function deliver(actorId: string | null, topic: NotificationTopic, title: string, body: string, targets: PushTarget[]) {
  const result = await sendPush(targets, { title, body, data: { topic } });

  if (result.invalidTokens.length > 0) {
    await prisma.pushToken.deleteMany({ where: { token: { in: result.invalidTokens } } });
  }

  const log = await prisma.notificationLog.create({
    data: { topic, title, body, recipients: targets.length, delivered: result.delivered, createdById: actorId },
    select: { id: true, topic: true, recipients: true, delivered: true, createdAt: true },
  });
  await recordAudit({
    actorId,
    action: 'notification.send',
    entity: 'notification',
    entityId: log.id,
    metadata: { topic, recipients: targets.length, delivered: result.delivered },
  });
  return log;
}
