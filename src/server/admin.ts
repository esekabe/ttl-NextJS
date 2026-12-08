import type { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import type { AuthUser } from './auth';
import { prisma } from './db';
import { BadRequest, Forbidden, NotFound } from './errors';
import { ContentStatus, DataRequestStatus, PrayerStatus, RoleName } from './enums';
import { pageOf, type PaginationQuery } from './validation';

const userSummarySelect = {
  id: true,
  email: true,
  name: true,
  isActive: true,
  createdAt: true,
  roles: { select: { role: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

type UserSummary = Prisma.UserGetPayload<{ select: typeof userSummarySelect }>;

function summarize(user: UserSummary) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isActive: user.isActive,
    createdAt: user.createdAt,
    roles: user.roles.map((link) => link.role.name as RoleName),
  };
}

export async function listUsers(query: PaginationQuery & { q?: string; role?: RoleName }) {
  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (query.q) where.OR = [{ email: { contains: query.q } }, { name: { contains: query.q } }];
  if (query.role) where.roles = { some: { role: { name: query.role } } };

  const rows = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: userSummarySelect,
    ...pageOf(query),
  });
  return rows.map(summarize);
}

export async function setRoles(actor: AuthUser, userId: string, requested: RoleName[]) {
  const roles = [...new Set(requested)];
  if (userId === actor.id && !roles.includes(RoleName.ADMIN)) {
    throw BadRequest('No podés quitarte tu propio rol de administrador.');
  }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw NotFound('El usuario no existe.');

  const dbRoles = await prisma.role.findMany({ where: { name: { in: roles } }, select: { id: true } });
  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId } }),
    prisma.userRole.createMany({ data: dbRoles.map((role) => ({ userId, roleId: role.id })) }),
  ]);

  await recordAudit({ actorId: actor.id, action: 'admin.roles.set', entity: 'user', entityId: userId, metadata: { roles } });
  return getUser(userId);
}

export async function setStatus(actor: AuthUser, userId: string, isActive: boolean) {
  if (userId === actor.id && !isActive) throw Forbidden('No podés desactivar tu propia cuenta.');
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw NotFound('El usuario no existe.');

  const operations: Prisma.PrismaPromise<unknown>[] = [prisma.user.update({ where: { id: userId }, data: { isActive } })];
  // Al desactivar una cuenta se cierran todas sus sesiones.
  if (!isActive) operations.push(prisma.session.deleteMany({ where: { userId } }));
  await prisma.$transaction(operations);

  await recordAudit({
    actorId: actor.id,
    action: isActive ? 'admin.user.enable' : 'admin.user.disable',
    entity: 'user',
    entityId: userId,
  });
  return getUser(userId);
}

// Peticiones sin texto ni datos de contacto: el administrador sólo asigna.
export function listPrayerRequests(query: PaginationQuery & { status?: PrayerStatus }) {
  return prisma.prayerRequest.findMany({
    where: { deletedAt: null, ...(query.status ? { status: query.status } : {}) },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      status: true,
      contactRequested: true,
      createdAt: true,
      updatedAt: true,
      assignee: { select: { id: true, name: true } },
    },
    ...pageOf(query),
  });
}

export function listDataRequests(query: PaginationQuery & { status?: DataRequestStatus }) {
  return prisma.dataRequest.findMany({
    where: query.status ? { status: query.status } : {},
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      kind: true,
      status: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true } },
    },
    ...pageOf(query),
  });
}

export async function processDataRequest(actor: AuthUser, id: string, note?: string) {
  const current = await prisma.dataRequest.findUnique({ where: { id }, select: { id: true, status: true, kind: true } });
  if (!current) throw NotFound('La solicitud no existe.');
  if (current.status === DataRequestStatus.PROCESADA) throw BadRequest('La solicitud ya está procesada.');

  const row = await prisma.dataRequest.update({
    where: { id },
    data: { status: DataRequestStatus.PROCESADA },
    select: { id: true, kind: true, status: true, createdAt: true },
  });
  await recordAudit({
    actorId: actor.id,
    action: 'admin.data_request.process',
    entity: 'data_request',
    entityId: id,
    metadata: { kind: current.kind, note: note ?? null },
  });
  return row;
}

export function listAudit(query: PaginationQuery & { action?: string }) {
  return prisma.auditLog.findMany({
    where: query.action ? { action: { startsWith: query.action } } : {},
    orderBy: { createdAt: 'desc' },
    select: { id: true, action: true, entity: true, entityId: true, metadata: true, createdAt: true, actorId: true },
    ...pageOf(query),
  });
}

// Sólo agregados: no se exponen textos ni datos personales de las peticiones.
export async function dashboard() {
  const now = new Date();
  const [users, upcomingEvents, publishedSermons, publishedNews, prayerByStatus, pendingDataRequests] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.event.findMany({
      where: { date: { gte: startOfDay(now) } },
      orderBy: { date: 'asc' },
      take: 5,
      select: { id: true, title: true, date: true, capacity: true, _count: { select: { registrations: true } } },
    }),
    prisma.sermon.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.newsPost.count({ where: { status: ContentStatus.PUBLISHED } }),
    prisma.prayerRequest.groupBy({ by: ['status'], _count: { _all: true }, where: { deletedAt: null } }),
    prisma.dataRequest.count({ where: { status: DataRequestStatus.PENDIENTE } }),
  ]);

  const prayerCounts = Object.fromEntries(Object.values(PrayerStatus).map((status) => [status, 0])) as Record<PrayerStatus, number>;
  for (const row of prayerByStatus) prayerCounts[row.status as PrayerStatus] = row._count._all;

  return {
    users,
    publishedSermons,
    publishedNews,
    pendingDataRequests,
    prayerRequestsByStatus: prayerCounts,
    upcomingEvents: upcomingEvents.map((event) => ({
      id: event.id,
      title: event.title,
      date: event.date,
      capacity: event.capacity,
      registeredCount: event._count.registrations,
    })),
  };
}

async function getUser(userId: string) {
  return summarize(await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: userSummarySelect }));
}

function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
