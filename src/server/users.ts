import type { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import { prisma } from './db';
import type { DataRequestKind } from './enums';

const preferenceSelect = { events: true, sermons: true, news: true, prayer: true } as const;

export async function updateProfile(userId: string, input: { name?: string; phone?: string | null }) {
  const data: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.phone !== undefined) data.phone = input.phone || null;
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, name: true, email: true, phone: true },
  });
  await recordAudit({ actorId: userId, action: 'user.profile.update', entity: 'user', entityId: userId });
  return user;
}

export function getPreferences(userId: string) {
  return prisma.notificationPreference.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: preferenceSelect,
  });
}

export function updatePreferences(userId: string, input: Partial<Record<'events' | 'sermons' | 'news' | 'prayer', boolean>>) {
  return prisma.notificationPreference.upsert({
    where: { userId },
    create: { userId, ...input },
    update: input,
    select: preferenceSelect,
  });
}

export function favorites(userId: string) {
  return prisma.favorite.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      createdAt: true,
      sermon: { select: { id: true, title: true, series: true, speaker: true, date: true, videoUrl: true } },
    },
  });
}

export async function createDataRequest(userId: string, kind: DataRequestKind) {
  const request = await prisma.dataRequest.create({
    data: { userId, kind },
    select: { id: true, kind: true, status: true, createdAt: true },
  });
  await recordAudit({
    actorId: userId,
    action: 'user.data_request',
    entity: 'data_request',
    entityId: request.id,
    metadata: { kind },
  });
  return request;
}

export function dataRequests(userId: string) {
  return prisma.dataRequest.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, kind: true, status: true, createdAt: true },
  });
}
