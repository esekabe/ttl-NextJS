import type { PrismaClient } from '@/generated/prisma/client';

import { hashPassword } from './crypto';
import { joinTags, RoleName } from './enums';

export const DEMO_PASSWORD = 'TTL-Demo-2026';

// Las fechas se calculan desde hoy para que la agenda de demostración siempre tenga actividades próximas.
function daysFromToday(days: number): string {
  const date = new Date(Date.now() - 3 * 60 * 60 * 1000); // hoy en Córdoba (UTC-3)
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function nextSunday(): string {
  const today = new Date(`${daysFromToday(0)}T12:00:00Z`).getUTCDay();
  return daysFromToday(today === 0 ? 7 : 7 - today);
}

// Los eventos se cargan en hora de Córdoba (UTC-3).
function eventStartsAt(isoDate: string, time: string): Date {
  return new Date(`${isoDate}T${time}:00-03:00`);
}

const demoUsers: { email: string; name: string; roles: RoleName[]; phone?: string }[] = [
  { email: 'usuario@ttl.test', name: 'Usuario Registrado', roles: [RoleName.USUARIO] },
  { email: 'miembro@ttl.test', name: 'Miembro Demo', roles: [RoleName.MIEMBRO], phone: '+54 351 555 0101' },
  { email: 'lider@ttl.test', name: 'Líder de Grupo', roles: [RoleName.LIDER], phone: '+54 351 555 0102' },
  { email: 'pastoral@ttl.test', name: 'Equipo Pastoral', roles: [RoleName.PASTORAL] },
  { email: 'editor@ttl.test', name: 'Editor de Contenidos', roles: [RoleName.EDITOR] },
  { email: 'admin@ttl.test', name: 'Administrador', roles: [RoleName.ADMIN] },
];

const EVENT_IDS = {
  reunionDomingo: '10000000-0000-4000-8000-000000000001',
  encuentroNuevos: '10000000-0000-4000-8000-000000000002',
  tallerFormacion: '10000000-0000-4000-8000-000000000003',
};

// Datos de prueba para desarrollo. Se niega a ejecutarse en producción.
// Todas las cuentas usan la misma contraseña de demostración (ver README).
export async function seedDemo(prisma: PrismaClient, log: (line: string) => void = console.log): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('El seed de demostración no puede ejecutarse en producción.');
  }

  for (const name of Object.values(RoleName)) {
    await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
  }
  const roles = await prisma.role.findMany();
  const roleId = (name: RoleName) => roles.find((role) => role.name === name)!.id;

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const users = new Map<string, string>();
  for (const demo of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: demo.email },
      update: { name: demo.name, passwordHash, isActive: true, deletedAt: null, phone: demo.phone ?? null },
      create: {
        email: demo.email,
        name: demo.name,
        passwordHash,
        phone: demo.phone ?? null,
        preferences: { create: { events: true, sermons: true, news: true, prayer: true } },
      },
    });
    users.set(demo.email, user.id);

    await prisma.userRole.deleteMany({ where: { userId: user.id } });
    await prisma.userRole.createMany({
      data: demo.roles.map((role) => ({ userId: user.id, roleId: roleId(role) })),
    });
  }

  const leaderId = users.get('lider@ttl.test')!;
  const pastoralId = users.get('pastoral@ttl.test')!;
  const usuarioId = users.get('usuario@ttl.test')!;

  const events = [
    {
      id: EVENT_IDS.reunionDomingo,
      title: 'Reunión general del domingo',
      kind: 'REUNION' as const,
      date: nextSunday(),
      time: '10:00',
      place: 'Sede TTL (dirección a confirmar)',
      description: 'Encuentro general de la comunidad con alabanza, enseñanza y tiempo de oración.',
      capacity: 200,
      organizerId: leaderId,
    },
    {
      id: EVENT_IDS.encuentroNuevos,
      title: 'Encuentro para nuevos',
      kind: 'EVENTO' as const,
      date: daysFromToday(5),
      time: '19:00',
      place: 'Sede TTL (dirección a confirmar)',
      description: 'Un espacio para conocer TTL, sus propósitos y los próximos pasos para integrarte.',
      capacity: 40,
      organizerId: leaderId,
    },
    {
      id: EVENT_IDS.tallerFormacion,
      title: 'Taller de formación',
      kind: 'EVENTO' as const,
      date: daysFromToday(12),
      time: '09:30',
      place: 'Salón de formación (a confirmar)',
      description: 'Taller introductorio de formación y discipulado. Cupos limitados.',
      capacity: 3,
      organizerId: leaderId,
    },
  ];
  for (const event of events) {
    const { date, ...rest } = event;
    const data = { ...rest, date: new Date(date), startsAt: eventStartsAt(date, event.time) };
    await prisma.event.upsert({ where: { id: event.id }, update: data, create: data });
  }

  const sermons = [
    {
      id: '20000000-0000-4000-8000-000000000001',
      title: 'Un lugar para cada uno',
      series: 'Conectados',
      speaker: 'Pastor a confirmar',
      date: daysFromToday(-1),
      summary: 'Una reflexión sobre el valor de cada persona dentro de la comunidad.',
      tags: ['comunidad', 'identidad'],
    },
    {
      id: '20000000-0000-4000-8000-000000000002',
      title: 'La oración que transforma',
      series: 'Vida de oración',
      speaker: 'Pastor a confirmar',
      date: daysFromToday(-8),
      summary: 'Cómo la oración cambia nuestra manera de vivir y de servir.',
      tags: ['oración'],
    },
    {
      id: '20000000-0000-4000-8000-000000000003',
      title: 'Crecer juntos',
      series: 'Conectados',
      speaker: 'Pastor a confirmar',
      date: daysFromToday(-15),
      summary: 'El rol de los grupos y del servicio en el crecimiento espiritual.',
      tags: ['grupos', 'servicio'],
    },
  ];
  for (const sermon of sermons) {
    const { date, tags, ...rest } = sermon;
    const data = {
      ...rest,
      tags: joinTags(tags),
      date: new Date(date),
      videoUrl: 'https://tomatulugar.com/',
      status: 'PUBLISHED' as const,
      publishedAt: new Date(date),
    };
    await prisma.sermon.upsert({ where: { id: sermon.id }, update: data, create: data });
  }

  const news = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      title: 'Abrimos inscripciones para el taller de formación',
      body: 'Ya están disponibles los cupos para el taller de formación. Son pocos lugares: inscribite desde la agenda.',
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      title: 'Horarios especiales de oración',
      body: 'Durante diciembre se sumarán encuentros de oración. Consultá la Casa de Oración para ver los horarios vigentes.',
    },
  ];
  for (const post of news) {
    const data = { ...post, status: 'PUBLISHED' as const, publishedAt: new Date(`${daysFromToday(-3)}T12:00:00Z`) };
    await prisma.newsPost.upsert({ where: { id: post.id }, update: data, create: data });
  }

  const slots = [
    { id: '40000000-0000-4000-8000-000000000001', day: 'Lunes a viernes', time: '07:00', title: 'Oración matinal', place: 'Online (enlace a confirmar)' },
    { id: '40000000-0000-4000-8000-000000000002', day: 'Miércoles', time: '20:00', title: 'Encuentro de intercesión', place: 'Sede TTL (a confirmar)' },
  ];
  for (const slot of slots) {
    await prisma.prayerSlot.upsert({ where: { id: slot.id }, update: slot, create: slot });
  }

  // Peticiones de ejemplo para probar la privacidad:
  // - una sin asignar (sólo la ve el usuario; el admin puede asignarla)
  // - una asignada al pastoral (la ven el usuario y el pastoral, el admin no)
  const requests = [
    {
      id: '50000000-0000-4000-8000-000000000001',
      ownerId: usuarioId,
      assignedToId: null,
      status: 'RECIBIDA' as const,
      text: 'Pido oración por la búsqueda de trabajo de mi familia.',
      contactRequested: false,
    },
    {
      id: '50000000-0000-4000-8000-000000000002',
      ownerId: usuarioId,
      assignedToId: pastoralId,
      status: 'ASIGNADA' as const,
      text: 'Quisiera hablar con alguien del equipo pastoral sobre una situación personal.',
      contactRequested: true,
    },
  ];
  for (const request of requests) {
    await prisma.prayerRequest.upsert({ where: { id: request.id }, update: request, create: request });
  }

  log('Seed de demostración completado.');
  log(`Contraseña de todas las cuentas de prueba: ${DEMO_PASSWORD}`);
  for (const demo of demoUsers) {
    log(`  ${demo.roles.join(', ').padEnd(12)} ${demo.email}`);
  }
}
