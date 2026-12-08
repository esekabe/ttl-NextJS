import { recordAudit } from './audit';
import type { AuthUser } from './auth';
import { prisma } from './db';
import { BadRequest, NotFound } from './errors';
import { NotificationTopic, PrayerStatus, RoleName } from './enums';
import { notifyUser } from './notifications';

const ACTIVE_STATUSES: PrayerStatus[] = [PrayerStatus.ASIGNADA, PrayerStatus.EN_SEGUIMIENTO];
const slotSelect = { id: true, day: true, time: true, title: true, place: true } as const;

// Reglas de privacidad:
// - El texto lo ve sólo el solicitante y el pastoral asignado.
// - Los administradores asignan, pero nunca leen el texto ni cambian su estado.
// - Logs, auditoría y notificaciones nunca incluyen el texto.

export function listSlots() {
  return prisma.prayerSlot.findMany({
    where: { isActive: true },
    orderBy: [{ day: 'asc' }, { time: 'asc' }],
    select: slotSelect,
  });
}

export async function createSlot(actor: AuthUser, input: { day: string; time: string; title: string; place: string }) {
  const slot = await prisma.prayerSlot.create({ data: input, select: slotSelect });
  await recordAudit({ actorId: actor.id, action: 'prayer.slot.create', entity: 'prayer_slot', entityId: slot.id });
  return slot;
}

export async function createRequest(
  userId: string,
  input: { text: string; contactRequested?: boolean; shareWithCommunity?: boolean },
) {
  const request = await prisma.prayerRequest.create({
    data: {
      ownerId: userId,
      text: input.text,
      contactRequested: input.contactRequested ?? false,
      shareWithCommunity: input.shareWithCommunity ?? false,
    },
    select: { id: true, status: true, contactRequested: true, shareWithCommunity: true, createdAt: true },
  });
  await recordAudit({ actorId: userId, action: 'prayer.create', entity: 'prayer_request', entityId: request.id });
  return request;
}

export function myRequests(userId: string) {
  return prisma.prayerRequest.findMany({
    where: { ownerId: userId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      text: true,
      status: true,
      contactRequested: true,
      shareWithCommunity: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function updateConsent(userId: string, id: string, shareWithCommunity: boolean) {
  const result = await prisma.prayerRequest.updateMany({
    where: { id, ownerId: userId, deletedAt: null },
    data: { shareWithCommunity },
  });
  if (result.count === 0) throw NotFound('La petición no existe.');
  await recordAudit({
    actorId: userId,
    action: 'prayer.consent',
    entity: 'prayer_request',
    entityId: id,
    metadata: { shareWithCommunity },
  });
  return { id, shareWithCommunity };
}

// Bandeja del pastoral: sólo las peticiones asignadas a él.
export async function inbox(actor: AuthUser) {
  const rows = await prisma.prayerRequest.findMany({
    where: { assignedToId: actor.id, status: { in: ACTIVE_STATUSES }, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      text: true,
      status: true,
      contactRequested: true,
      createdAt: true,
      updatedAt: true,
      owner: { select: { name: true, email: true, phone: true } },
    },
  });
  await recordAudit({ actorId: actor.id, action: 'prayer.inbox.read', entity: 'prayer_request', metadata: { count: rows.length } });
  // El contacto del solicitante sólo se entrega si lo pidió.
  return rows.map(({ owner, ...row }) => ({
    ...row,
    contact: row.contactRequested ? { name: owner.name, email: owner.email, phone: owner.phone } : null,
  }));
}

export async function updateStatus(actor: AuthUser, id: string, input: { status: PrayerStatus; note?: string }) {
  // Si la petición no está asignada a este pastoral, responde como si no existiera.
  const request = await prisma.prayerRequest.findFirst({
    where: { id, assignedToId: actor.id, deletedAt: null },
    select: { id: true, status: true, ownerId: true },
  });
  if (!request) throw NotFound('La petición no existe.');
  if (request.status === PrayerStatus.CERRADA) throw BadRequest('La petición ya está cerrada.');
  if (input.status === PrayerStatus.RECIBIDA || input.status === PrayerStatus.ASIGNADA) {
    throw BadRequest('Ese estado sólo lo asigna el sistema.');
  }

  await prisma.$transaction([
    prisma.prayerFollowUp.create({
      data: { requestId: id, authorId: actor.id, fromStatus: request.status, toStatus: input.status, note: input.note },
    }),
    prisma.prayerRequest.update({ where: { id }, data: { status: input.status } }),
  ]);

  await recordAudit({
    actorId: actor.id,
    action: 'prayer.status',
    entity: 'prayer_request',
    entityId: id,
    metadata: { from: request.status, to: input.status },
  });
  await notifyUser(
    request.ownerId,
    NotificationTopic.PRAYER,
    'Novedades en tu petición',
    'Hay una actualización en tu petición de oración. Entrá a la app para verla.',
  );
  return { id, status: input.status };
}

// Asignación por administrador. No devuelve el texto de la petición.
export async function assign(actor: AuthUser, id: string, pastoralUserId: string) {
  const pastoral = await prisma.user.findUnique({
    where: { id: pastoralUserId },
    select: { id: true, roles: { select: { role: { select: { name: true } } } } },
  });
  if (!pastoral || !pastoral.roles.some((link) => link.role.name === RoleName.PASTORAL)) {
    throw BadRequest('El usuario indicado no pertenece al equipo pastoral.');
  }

  const request = await prisma.prayerRequest.findFirst({ where: { id, deletedAt: null }, select: { id: true, status: true } });
  if (!request) throw NotFound('La petición no existe.');
  if (request.status === PrayerStatus.CERRADA) throw BadRequest('No se puede asignar una petición cerrada.');

  const nextStatus = request.status === PrayerStatus.RECIBIDA ? PrayerStatus.ASIGNADA : request.status;
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.prayerRequest.update({
      where: { id },
      data: { assignedToId: pastoral.id, status: nextStatus },
      select: { id: true, status: true, assignedToId: true },
    });
    if (nextStatus !== request.status) {
      await tx.prayerFollowUp.create({
        data: { requestId: id, authorId: actor.id, fromStatus: request.status, toStatus: nextStatus },
      });
    }
    return row;
  });

  await recordAudit({
    actorId: actor.id,
    action: 'prayer.assign',
    entity: 'prayer_request',
    entityId: id,
    metadata: { assignedTo: pastoral.id },
  });
  await notifyUser(pastoral.id, NotificationTopic.PRAYER, 'Nueva petición asignada', 'Tenés una petición de oración asignada para atender.');
  return updated;
}
