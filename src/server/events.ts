import { randomUUID } from 'node:crypto';

import type { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import { hasRole, type AuthUser } from './auth';
import { prisma } from './db';
import { BadRequest, Conflict, Forbidden, NotFound } from './errors';
import { NotificationTopic, RoleName } from './enums';
import { notifyUser } from './notifications';
import { pageOf, type CreateEventInput, type UpdateEventInput } from './validation';

// Los eventos se cargan en hora de Córdoba (Argentina, UTC-3, sin horario de verano desde 2009).
const CORDOBA_OFFSET = '-03:00';

// Devuelve el instante real (UTC) de inicio de una actividad a partir de su fecha y hora locales.
export function eventStartsAt(isoDate: string, time: string): Date {
  return new Date(`${isoDate.slice(0, 10)}T${time}:00${CORDOBA_OFFSET}`);
}

export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const eventSelect = {
  id: true,
  title: true,
  kind: true,
  date: true,
  time: true,
  place: true,
  description: true,
  capacity: true,
  organizerId: true,
  _count: { select: { registrations: true } },
} satisfies Prisma.EventSelect;

type EventRow = Prisma.EventGetPayload<{ select: typeof eventSelect }>;

function present(event: EventRow) {
  const { _count, ...rest } = event;
  return {
    ...rest,
    registeredCount: _count.registrations,
    remaining: Math.max(event.capacity - _count.registrations, 0),
  };
}

export type EventView = ReturnType<typeof present>;

export async function listEvents(query: { kind?: string; from?: string; limit?: number; offset?: number }) {
  const from = query.from ? new Date(query.from.slice(0, 10)) : startOfToday();
  const rows = await prisma.event.findMany({
    where: { date: { gte: from }, ...(query.kind ? { kind: query.kind } : {}) },
    orderBy: [{ date: 'asc' }, { time: 'asc' }],
    select: eventSelect,
    ...pageOf(query),
  });
  return rows.map(present);
}

// Actividades entre dos fechas de calendario (AAAA-MM-DD, `to` exclusivo), incluidas las pasadas.
// La usa la vista de calendario de la agenda (mes, semana o lista).
export async function listEventsBetween(query: { from: string; to: string; kinds?: string[] }) {
  const rows = await prisma.event.findMany({
    where: {
      date: { gte: new Date(query.from), lt: new Date(query.to) },
      ...(query.kinds?.length ? { kind: { in: query.kinds } } : {}),
    },
    orderBy: [{ date: 'asc' }, { time: 'asc' }],
    select: eventSelect,
    take: 500,
  });
  return rows.map(present);
}

export async function getEvent(id: string) {
  return present(await findOrFail(id));
}

export async function createEvent(actor: AuthUser, input: CreateEventInput) {
  if (input.organizerId) await assertLeader(input.organizerId);
  const date = input.date.slice(0, 10);
  const event = await prisma.event.create({
    data: { ...input, date: new Date(date), startsAt: eventStartsAt(date, input.time) },
    select: eventSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'event.create', entity: 'event', entityId: event.id });
  return present(event);
}

export async function updateEvent(actor: AuthUser, id: string, input: UpdateEventInput) {
  const current = await findOrFail(id);
  const isEditor = hasRole(actor, RoleName.EDITOR, RoleName.ADMIN);
  if (!isEditor) {
    if (current.organizerId !== actor.id) throw Forbidden('Solo podés modificar las actividades que organizás.');
    if (input.organizerId !== undefined) throw Forbidden('Solo editores o administradores pueden cambiar el responsable.');
  }
  if (input.organizerId) await assertLeader(input.organizerId);
  if (input.capacity !== undefined && input.capacity < current._count.registrations) {
    throw BadRequest('La capacidad no puede ser menor que la cantidad de inscriptos.');
  }

  const { date, ...rest } = input;
  const newDate = date ? date.slice(0, 10) : toDateOnly(current.date);
  const newTime = input.time ?? current.time;
  const event = await prisma.event.update({
    where: { id },
    data: { ...rest, ...(date ? { date: new Date(newDate) } : {}), startsAt: eventStartsAt(newDate, newTime) },
    select: eventSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'event.update', entity: 'event', entityId: id });
  return present(event);
}

export type RegistrationStatus = 'REGISTERED' | 'ALREADY_REGISTERED' | 'CANCELLED' | 'NOT_REGISTERED';

// Inscripción idempotente que nunca supera el cupo.
// El cupo se verifica dentro de una sola sentencia INSERT ... SELECT ... WHERE (atómica en la base),
// y la restricción única (evento, usuario) evita duplicados. A diferencia del candado en memoria de la
// API original, esto también funciona con varias instancias o procesos.
export async function registerForEvent(eventId: string, userId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { title: true } });
  if (!event) throw NotFound('La actividad no existe.');

  const already = () =>
    prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId } }, select: { id: true } });

  let changed = false;
  if (!(await already())) {
    const inserted = await prisma.$executeRaw`
      INSERT INTO "EventRegistration" ("id", "eventId", "userId", "createdAt")
      SELECT ${randomUUID()}, ${eventId}, ${userId}, ${Date.now()}
      WHERE (SELECT COUNT(*) FROM "EventRegistration" WHERE "eventId" = ${eventId})
          < (SELECT "capacity" FROM "Event" WHERE "id" = ${eventId})
      ON CONFLICT ("eventId", "userId") DO NOTHING`;
    if (inserted === 0 && !(await already())) {
      throw Conflict('No quedan cupos disponibles para esta actividad.');
    }
    changed = inserted > 0;
  }

  if (changed) {
    await notifyUser(userId, NotificationTopic.EVENTS, 'Inscripción confirmada', `Quedaste inscripto en "${event.title}".`);
  }
  const current = await getEvent(eventId);
  return {
    eventId,
    status: (changed ? 'REGISTERED' : 'ALREADY_REGISTERED') as RegistrationStatus,
    registeredCount: current.registeredCount,
    remaining: current.remaining,
  };
}

export async function cancelRegistration(eventId: string, userId: string) {
  await findOrFail(eventId);
  const result = await prisma.eventRegistration.deleteMany({ where: { eventId, userId } });
  const current = await getEvent(eventId);
  return {
    eventId,
    status: (result.count > 0 ? 'CANCELLED' : 'NOT_REGISTERED') as RegistrationStatus,
    registeredCount: current.registeredCount,
    remaining: current.remaining,
  };
}

export async function myRegistrations(userId: string) {
  const rows = await prisma.eventRegistration.findMany({
    where: { userId },
    orderBy: { event: { date: 'asc' } },
    select: { createdAt: true, event: { select: eventSelect } },
  });
  return rows.map((row) => ({ ...present(row.event), registeredAt: row.createdAt }));
}

// Lista de inscriptos: sólo editores, administradores y el líder responsable de la actividad.
export async function attendees(actor: AuthUser, eventId: string) {
  await assertCanManage(actor, eventId);
  const rows = await prisma.eventRegistration.findMany({
    where: { eventId },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true, user: { select: { id: true, name: true, email: true, phone: true } } },
  });
  await recordAudit({
    actorId: actor.id,
    action: 'event.attendees.read',
    entity: 'event',
    entityId: eventId,
    metadata: { count: rows.length },
  });
  return rows.map((row) => ({
    userId: row.user.id,
    name: row.user.name,
    email: row.user.email,
    phone: row.user.phone,
    registeredAt: row.createdAt,
  }));
}

export async function attendeesCsv(actor: AuthUser, eventId: string): Promise<string> {
  const rows = await attendees(actor, eventId);
  // Protege contra inyección de fórmulas al abrir el CSV en una planilla.
  const escape = (value: string | null) => {
    const raw = value ?? '';
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = rows.map((row) =>
    [escape(row.name), escape(row.email), escape(row.phone), escape(row.registeredAt.toISOString())].join(','),
  );
  return ['nombre,email,telefono,inscripto_el', ...lines].join('\n');
}

// Actividades que organiza un líder (para su vista en el panel).
export async function organizedBy(userId: string) {
  const rows = await prisma.event.findMany({
    where: { organizerId: userId },
    orderBy: [{ date: 'asc' }, { time: 'asc' }],
    select: eventSelect,
  });
  return rows.map(present);
}

async function findOrFail(id: string): Promise<EventRow> {
  const event = await prisma.event.findUnique({ where: { id }, select: eventSelect });
  if (!event) throw NotFound('La actividad no existe.');
  return event;
}

async function assertCanManage(actor: AuthUser, eventId: string): Promise<void> {
  const event = await findOrFail(eventId);
  if (hasRole(actor, RoleName.EDITOR, RoleName.ADMIN)) return;
  if (hasRole(actor, RoleName.LIDER) && event.organizerId === actor.id) return;
  throw Forbidden('No tenés acceso a los inscriptos de esta actividad.');
}

async function assertLeader(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { roles: { select: { role: { select: { name: true } } } } },
  });
  if (!user || !user.roles.some((link) => link.role.name === RoleName.LIDER)) {
    throw BadRequest('El responsable indicado no tiene el rol de líder.');
  }
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function isRegistered(eventId: string, userId: string): Promise<boolean> {
  const row = await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId } }, select: { id: true } });
  return !!row;
}
