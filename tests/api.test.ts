import { beforeAll, describe, expect, it } from 'vitest';

import { hashPassword, hashSessionToken, verifyPassword, generateSessionToken } from '@/server/crypto';
import { ensureRoles, prisma } from '@/server/db';
import { RoleName } from '@/server/enums';
import { lastMailTo } from '@/server/mail';
import { runReminders } from '@/server/reminders';

import { call } from './client';

// Port de la suite e2e de ttl-api (NestJS) a los route handlers de Next.js, más pruebas propias de esta versión.
// Corre contra una base SQLite temporal creada en tests/setup.ts.

const PASSWORD = 'Clave-Segura-2026';

async function registerUser(name: string, email: string): Promise<{ token: string; id: string }> {
  const res = await call('POST', 'auth/register', { body: { name, email, password: PASSWORD } });
  expect(res.status).toBe(201);
  return { token: res.body.token, id: res.body.user.id };
}

async function login(email: string, password = PASSWORD): Promise<{ token: string; id: string }> {
  const res = await call('POST', 'auth/login', { body: { email, password } });
  expect(res.status).toBe(200);
  return { token: res.body.token, id: res.body.user.id };
}

async function grant(userId: string, role: RoleName): Promise<void> {
  const roleRow = await prisma.role.findUniqueOrThrow({ where: { name: role } });
  await prisma.userRole.create({ data: { userId, roleId: roleRow.id } });
}

beforeAll(async () => {
  await ensureRoles();
});

describe('crypto', () => {
  it('verifica la contraseña correcta, rechaza una incorrecta y usa sal distinta', async () => {
    const stored = await hashPassword('Clave-Segura-2026');
    expect(await verifyPassword('Clave-Segura-2026', stored)).toBe(true);
    expect(await verifyPassword('Clave-Incorrecta', stored)).toBe(false);
    expect(await hashPassword('misma-clave-123')).not.toBe(await hashPassword('misma-clave-123'));
    expect(await verifyPassword('cualquiera', 'texto-plano')).toBe(false);
  });

  it('guarda sólo el hash del token de sesión', () => {
    const token = generateSessionToken();
    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(token)).not.toContain(token);
  });
});

describe('autenticación', () => {
  it('guarda la contraseña encriptada y nunca en texto plano', async () => {
    const user = await registerUser('Ana Prueba', 'ana@ttl.test');
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.passwordHash).not.toContain(PASSWORD);
    expect(row.passwordHash.startsWith('scrypt$')).toBe(true);
  });

  it('rechaza emails duplicados y contraseñas cortas (con mensajes en español)', async () => {
    expect((await call('POST', 'auth/register', { body: { name: 'Ana', email: 'ANA@ttl.test', password: PASSWORD } })).status).toBe(409);
    const short = await call('POST', 'auth/register', { body: { name: 'Corta', email: 'corta@ttl.test', password: '123' } });
    expect(short.status).toBe(400);
    expect(short.body.message).toContain('La contraseña debe tener al menos 8 caracteres.');
  });

  it('rechaza propiedades desconocidas (forbidNonWhitelisted)', async () => {
    const res = await call('POST', 'auth/login', { body: { email: 'ana@ttl.test', password: PASSWORD, isAdmin: true } });
    expect(res.status).toBe(400);
  });

  it('inicia sesión, expone el perfil y cierra la sesión', async () => {
    expect((await call('POST', 'auth/login', { body: { email: 'ana@ttl.test', password: 'mal-clave-1' } })).status).toBe(401);
    const { token } = await login('ana@ttl.test');
    const me = await call('GET', 'auth/me', { token });
    expect(me.status).toBe(200);
    expect(me.body.roles).toEqual(['USUARIO']);

    expect((await call('POST', 'auth/logout', { token })).status).toBe(204);
    expect((await call('GET', 'auth/me', { token })).status).toBe(401);
  });

  it('guarda sólo el hash del token de sesión en la base', async () => {
    const { token } = await login('ana@ttl.test');
    const sessions = await prisma.session.findMany();
    expect(sessions.some((s) => s.tokenHash === token)).toBe(false);
  });
});

describe('sesión web por cookie', () => {
  it('la web recibe una cookie httpOnly y no el token en el cuerpo', async () => {
    const res = await call('POST', 'auth/login', {
      body: { email: 'ana@ttl.test', password: PASSWORD },
      headers: { 'x-ttl-client': 'web' },
    });
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('token');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toMatch(/ttl_session=/);
    expect(setCookie.toLowerCase()).toContain('httponly');
    expect(setCookie.toLowerCase()).toContain('samesite=lax');

    const cookie = /ttl_session=([^;]+)/.exec(setCookie)![1];
    const me = await call('GET', 'auth/me', { cookie });
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('ana@ttl.test');
  });

  it('rechaza escrituras con cookie desde otro sitio (CSRF) y las acepta desde el mismo', async () => {
    const res = await call('POST', 'auth/login', { body: { email: 'ana@ttl.test', password: PASSWORD }, headers: { 'x-ttl-client': 'web' } });
    const cookie = /ttl_session=([^;]+)/.exec(res.headers.get('set-cookie') ?? '')![1];
    const body = { events: true };

    const crossSite = await call('PATCH', 'users/me/preferences', { cookie, body, headers: { origin: 'https://malicioso.example', host: 'localhost:3000' } });
    expect(crossSite.status).toBe(403);
    const fetchSite = await call('PATCH', 'users/me/preferences', { cookie, body, headers: { 'sec-fetch-site': 'cross-site' } });
    expect(fetchSite.status).toBe(403);
    const sameSite = await call('PATCH', 'users/me/preferences', {
      cookie,
      body,
      headers: { origin: 'http://localhost:3000', host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
    });
    expect(sameSite.status).toBe(200);
  });

  it('una cookie vencida no rompe el contenido público', async () => {
    const res = await call('GET', 'events', { cookie: 'cookie-que-no-existe' });
    expect(res.status).toBe(200);
  });
});

describe('control de acceso por rol', () => {
  it('sólo editores y administradores crean actividades', async () => {
    const usuario = await registerUser('Beto', 'beto@ttl.test');
    const editor = await registerUser('Edi', 'edi@ttl.test');
    await grant(editor.id, RoleName.EDITOR);
    const body = {
      title: 'Evento de prueba',
      kind: 'EVENTO',
      date: '2026-12-20',
      time: '18:00',
      place: 'Sede',
      description: 'Descripción de prueba',
      capacity: 10,
    };
    expect((await call('POST', 'events', { token: usuario.token, body })).status).toBe(403);
    expect((await call('POST', 'events', { body })).status).toBe(401);
    const created = await call('POST', 'events', { token: editor.token, body });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ capacity: 10, registeredCount: 0, remaining: 10 });
  });

  it('la bandeja pastoral y el panel admin están separados', async () => {
    const usuario = await registerUser('Carla', 'carla@ttl.test');
    const pastoral = await registerUser('Pastor', 'pastor@ttl.test');
    const admin = await registerUser('Admin', 'admin@ttl.test');
    await grant(pastoral.id, RoleName.PASTORAL);
    await grant(admin.id, RoleName.ADMIN);

    expect((await call('GET', 'prayer/inbox', { token: usuario.token })).status).toBe(403);
    expect((await call('GET', 'prayer/inbox', { token: admin.token })).status).toBe(403);
    expect((await call('GET', 'admin/users', { token: pastoral.token })).status).toBe(403);
    expect((await call('GET', 'admin/users', { token: admin.token })).status).toBe(200);
  });

  it('el contenido público funciona sin sesión y oculta borradores', async () => {
    await prisma.sermon.create({
      data: {
        title: 'Borrador secreto',
        series: 'Serie',
        speaker: 'Orador',
        date: new Date('2026-11-01'),
        summary: 'Resumen',
        tags: '',
        videoUrl: 'https://tomatulugar.com/',
        status: 'DRAFT',
      },
    });
    const list = await call('GET', 'sermons');
    expect(list.status).toBe(200);
    expect(list.body.some((s: { title: string }) => s.title === 'Borrador secreto')).toBe(false);
  });

  it('valida el formato de los identificadores', async () => {
    expect((await call('GET', 'events/no-es-un-uuid')).status).toBe(400);
  });
});

describe('peticiones de oración (privacidad)', () => {
  it('cada usuario sólo ve sus propias peticiones', async () => {
    const ana = await login('ana@ttl.test');
    const carla = await login('carla@ttl.test');
    expect((await call('POST', 'prayer/requests', { token: ana.token, body: { text: 'Oración privada de Ana' } })).status).toBe(201);
    const mine = await call('GET', 'prayer/requests/mine', { token: carla.token });
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(0);
  });

  it('el pastoral sólo accede a peticiones asignadas; el admin no lee el texto', async () => {
    const owner = await registerUser('Dueña', 'dueña@ttl.test');
    const pastoral = await login('pastor@ttl.test');
    const admin = await login('admin@ttl.test');
    const created = await call('POST', 'prayer/requests', { token: owner.token, body: { text: 'Necesito oración por mi salud.' } });
    expect(created.status).toBe(201);

    const assigned = await call('POST', `prayer/requests/${created.body.id}/assign`, {
      token: admin.token,
      body: { pastoralUserId: pastoral.id },
    });
    expect(assigned.status).toBe(201);
    expect(assigned.body).not.toHaveProperty('text');

    const inbox = await call('GET', 'prayer/inbox', { token: pastoral.token });
    expect(inbox.status).toBe(200);
    expect(inbox.body.map((r: { id: string }) => r.id)).toContain(created.body.id);

    const updated = await call('PATCH', `prayer/requests/${created.body.id}/status`, {
      token: pastoral.token,
      body: { status: 'EN_SEGUIMIENTO', note: 'Primer contacto' },
    });
    expect(updated.status).toBe(200);

    // La auditoría nunca guarda el texto de la petición.
    const logs = await prisma.auditLog.findMany({ where: { entity: 'prayer_request' } });
    expect(JSON.stringify(logs)).not.toContain('Necesito oración por mi salud.');
  });

  it('un pastoral no asignado recibe 404 al intentar tocar una petición ajena', async () => {
    const otro = await registerUser('Otro Pastor', 'otro-pastor@ttl.test');
    await grant(otro.id, RoleName.PASTORAL);
    const request = await prisma.prayerRequest.findFirstOrThrow({ where: { assignedToId: { not: null } } });
    const res = await call('PATCH', `prayer/requests/${request.id}/status`, { token: otro.token, body: { status: 'CERRADA' } });
    expect(res.status).toBe(404);
  });
});

describe('inscripciones a actividades', () => {
  let eventId: string;

  beforeAll(async () => {
    const event = await prisma.event.create({
      data: {
        title: 'Taller con cupo 3',
        kind: 'EVENTO',
        date: new Date('2026-12-30'),
        time: '10:00',
        startsAt: new Date('2026-12-30T10:00:00-03:00'),
        place: 'Salón',
        description: 'Cupo limitado',
        capacity: 3,
      },
    });
    eventId = event.id;
  });

  it('nunca supera el cupo con solicitudes simultáneas', async () => {
    const users = await Promise.all(Array.from({ length: 8 }, (_, i) => registerUser(`Concurrente ${i}`, `concurrente${i}@ttl.test`)));
    const results = await Promise.all(users.map((user) => call('POST', `events/${eventId}/registration`, { token: user.token })));
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(3);
    expect(statuses.filter((s) => s === 409)).toHaveLength(5);
    expect(await prisma.eventRegistration.count({ where: { eventId } })).toBe(3);
  });

  it('la inscripción es idempotente y la cancelación libera el cupo', async () => {
    const [inscripto] = await prisma.eventRegistration.findMany({ where: { eventId }, take: 1 });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: inscripto.userId } });
    const { token } = await login(user.email);

    const again = await call('POST', `events/${eventId}/registration`, { token });
    expect(again.status).toBe(201);
    expect(again.body.status).toBe('ALREADY_REGISTERED');

    const cancelled = await call('DELETE', `events/${eventId}/registration`, { token });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('CANCELLED');
    expect(cancelled.body.remaining).toBe(1);

    const notAnymore = await call('DELETE', `events/${eventId}/registration`, { token });
    expect(notAnymore.status).toBe(200);
    expect(notAnymore.body.status).toBe('NOT_REGISTERED');
  });

  it('el líder sólo ve los inscriptos de sus propias actividades', async () => {
    const lider = await registerUser('Líder', 'lider@ttl.test');
    await grant(lider.id, RoleName.LIDER);
    const otroLider = await registerUser('Otro líder', 'otro-lider@ttl.test');
    await grant(otroLider.id, RoleName.LIDER);
    await prisma.event.update({ where: { id: eventId }, data: { organizerId: lider.id } });

    expect((await call('GET', `events/${eventId}/registrations`, { token: lider.token })).status).toBe(200);
    expect((await call('GET', `events/${eventId}/registrations`, { token: otroLider.token })).status).toBe(403);
    expect((await call('GET', `events/${eventId}/registrations.csv`, { token: otroLider.token })).status).toBe(403);

    const mine = await call('GET', 'users/me/organized-events', { token: lider.token });
    expect(mine.body.map((e: { id: string }) => e.id)).toEqual([eventId]);
  });

  it('el CSV de inscriptos escapa fórmulas de planilla', async () => {
    const malicioso = await registerUser('=HYPERLINK("http://x")', 'formula@ttl.test');
    await prisma.event.update({ where: { id: eventId }, data: { capacity: 10 } });
    await call('POST', `events/${eventId}/registration`, { token: malicioso.token });
    const lider = await login('lider@ttl.test');
    const csv = await call('GET', `events/${eventId}/registrations.csv`, { token: lider.token });
    expect(csv.status).toBe(200);
    expect(csv.headers.get('content-type')).toContain('text/csv');
    expect(csv.text).toContain(`"'=HYPERLINK(""http://x"")"`);
  });
});

describe('opt-in de notificaciones', () => {
  it('todas las preferencias arrancan desactivadas', async () => {
    const user = await registerUser('Opt In', 'optin@ttl.test');
    const prefs = await call('GET', 'users/me/preferences', { token: user.token });
    expect(prefs.status).toBe(200);
    expect(prefs.body).toEqual({ events: false, sermons: false, news: false, prayer: false });
  });
});

describe('transmisión en vivo', () => {
  it('es pública y sólo editores la cambian', async () => {
    const usuario = await registerUser('Live Usuario', 'live-usuario@ttl.test');
    const editor = await login('edi@ttl.test');

    const initial = await call('GET', 'live');
    expect(initial.body.isLive).toBe(false);

    expect((await call('PUT', 'live', { token: usuario.token, body: { isLive: true, url: 'https://youtube.com/live/abc' } })).status).toBe(403);
    expect((await call('PUT', 'live', { token: editor.token, body: { isLive: true } })).status).toBe(400);
    expect((await call('PUT', 'live', { token: editor.token, body: { isLive: true, url: 'http://inseguro.com' } })).status).toBe(400);
    const ok = await call('PUT', 'live', { token: editor.token, body: { isLive: true, title: 'Reunión general', url: 'https://youtube.com/live/abc' } });
    expect(ok.status).toBe(200);
    const live = await call('GET', 'live');
    expect(live.body).toMatchObject({ isLive: true, url: 'https://youtube.com/live/abc', title: 'Reunión general' });
  });
});

describe('recordatorios de actividades', () => {
  it('envía un solo recordatorio a quien aceptó avisos y lo marca como enviado', async () => {
    const aceptaAvisos = await registerUser('Recuerda', 'recuerda@ttl.test');
    expect((await call('PATCH', 'users/me/preferences', { token: aceptaAvisos.token, body: { events: true } })).status).toBe(200);
    const noAcepta = await registerUser('No recuerda', 'no-recuerda@ttl.test');

    const now = new Date();
    const event = await prisma.event.create({
      data: {
        title: 'Actividad próxima',
        kind: 'EVENTO',
        date: new Date(now.toISOString().slice(0, 10)),
        time: '12:00',
        startsAt: new Date(now.getTime() + 90 * 60 * 1000),
        place: 'Sede',
        description: 'Recordatorio de prueba',
        capacity: 50,
      },
    });
    expect((await call('POST', `events/${event.id}/registration`, { token: aceptaAvisos.token })).status).toBe(201);
    expect((await call('POST', `events/${event.id}/registration`, { token: noAcepta.token })).status).toBe(201);

    const first = await runReminders(now);
    expect(first.sent).toBe(2);
    const logs = await prisma.notificationLog.count({ where: { topic: 'EVENTS', body: { contains: 'menos de 2 horas' } } });
    expect(logs).toBe(1);

    const second = await runReminders(now);
    expect(second.sent).toBe(0);
    const marked = await prisma.eventRegistration.findMany({ where: { eventId: event.id } });
    expect(marked.every((r) => r.remind2hSentAt !== null)).toBe(true);
  });

  it('el endpoint de cron exige CRON_SECRET', async () => {
    process.env.CRON_SECRET = 'secreto-de-prueba-123';
    expect((await call('POST', 'cron/reminders')).status).toBe(401);
    expect((await call('POST', 'cron/reminders', { headers: { authorization: 'Bearer otro' } })).status).toBe(401);
    const ok = await call('POST', 'cron/reminders', { headers: { authorization: 'Bearer secreto-de-prueba-123' } });
    expect(ok.status).toBe(200);
    expect(ok.body).toHaveProperty('sent');
  });
});

describe('recuperación de contraseña', () => {
  const extractToken = (text: string) => /restablecer\?token=([A-Za-z0-9_-]+)/.exec(text)?.[1];

  it('responde igual exista o no la cuenta', async () => {
    expect((await call('POST', 'auth/password/forgot', { body: { email: 'no-existe@ttl.test' } })).status).toBe(202);
    expect((await call('POST', 'auth/password/forgot', { body: { email: 'ana@ttl.test' } })).status).toBe(202);
  });

  it('cambia la contraseña con un enlace de un solo uso y cierra las sesiones', async () => {
    const nueva = 'Nueva-Clave-2026';
    const { token: session } = await login('ana@ttl.test');
    expect((await call('POST', 'auth/password/forgot', { body: { email: 'ana@ttl.test' } })).status).toBe(202);

    const mail = lastMailTo('ana@ttl.test');
    const token = mail ? extractToken(mail.text) : undefined;
    expect(token).toBeDefined();
    expect(mail!.text).toContain('http://localhost:3000/restablecer?token=');

    expect((await call('POST', 'auth/password/reset', { body: { token: 'token-falso-de-largo-suficiente', password: nueva } })).status).toBe(400);
    expect((await call('POST', 'auth/password/reset', { body: { token, password: nueva } })).status).toBe(204);

    expect((await call('POST', 'auth/login', { body: { email: 'ana@ttl.test', password: PASSWORD } })).status).toBe(401);
    expect((await call('POST', 'auth/login', { body: { email: 'ana@ttl.test', password: nueva } })).status).toBe(200);
    expect((await call('GET', 'auth/me', { token: session })).status).toBe(401);
    expect((await call('POST', 'auth/password/reset', { body: { token, password: 'Otra-Clave-2026' } })).status).toBe(400);
  });

  it('un enlace vencido no sirve', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'ana@ttl.test' } });
    const token = 'token-vencido-de-prueba-0123456789';
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashSessionToken(token), expiresAt: new Date(Date.now() - 60_000) },
    });
    expect((await call('POST', 'auth/password/reset', { body: { token, password: 'Clave-Vencida-2026' } })).status).toBe(400);
  });
});

describe('administración', () => {
  it('la lista de peticiones para asignar no incluye el texto ni el contacto', async () => {
    const owner = await registerUser('Dueño admin', 'dueno-admin@ttl.test');
    expect((await call('POST', 'prayer/requests', { token: owner.token, body: { text: 'Texto que no debe verse' } })).status).toBe(201);
    const admin = await login('admin@ttl.test');

    const list = await call('GET', 'admin/prayer/requests', { token: admin.token });
    expect(list.status).toBe(200);
    expect(list.body.length).toBeGreaterThan(0);
    for (const row of list.body) {
      expect(row).not.toHaveProperty('text');
      expect(row).not.toHaveProperty('owner');
    }
  });

  it('procesa una solicitud de datos una sola vez', async () => {
    const user = await registerUser('Solicita datos', 'solicita@ttl.test');
    const created = await call('POST', 'users/me/data-requests', { token: user.token, body: { kind: 'EXPORT' } });
    expect(created.status).toBe(201);
    const admin = await login('admin@ttl.test');

    const processed = await call('PATCH', `admin/data-requests/${created.body.id}`, { token: admin.token, body: { status: 'PROCESADA' } });
    expect(processed.status).toBe(200);
    expect(processed.body.status).toBe('PROCESADA');
    expect((await call('PATCH', `admin/data-requests/${created.body.id}`, { token: admin.token, body: { status: 'PROCESADA' } })).status).toBe(400);
  });

  it('desactivar una cuenta cierra sus sesiones; un admin no puede quitarse su rol', async () => {
    const admin = await login('admin@ttl.test');
    const target = await registerUser('Para desactivar', 'desactivar@ttl.test');
    expect((await call('PATCH', `admin/users/${target.id}/status`, { token: admin.token, body: { isActive: false } })).status).toBe(200);
    expect((await call('GET', 'auth/me', { token: target.token })).status).toBe(401);
    expect((await call('POST', 'auth/login', { body: { email: 'desactivar@ttl.test', password: PASSWORD } })).status).toBe(401);

    expect((await call('PUT', `admin/users/${admin.id}/roles`, { token: admin.token, body: { roles: ['USUARIO'] } })).status).toBe(400);
    const dashboard = await call('GET', 'admin/dashboard', { token: admin.token });
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.prayerRequestsByStatus).toHaveProperty('RECIBIDA');
  });
});

describe('notificaciones push', () => {
  it('registra el token, respeta las preferencias y rechaza formatos inválidos', async () => {
    const user = await registerUser('Push', 'push@ttl.test');
    const editor = await registerUser('Editor push', 'editor-push@ttl.test');
    await grant(editor.id, RoleName.EDITOR);

    expect((await call('POST', 'notifications/devices', { token: user.token, body: { token: 'token-invalido', platform: 'ANDROID' } })).status).toBe(400);
    expect((await call('POST', 'notifications/devices', { token: user.token, body: { token: 'ExponentPushToken[abc123]', platform: 'ANDROID' } })).status).toBe(201);

    // Por defecto no acepta noticias: no debe recibir el aviso.
    const news = await call('POST', 'notifications/broadcast', { token: editor.token, body: { topic: 'NEWS', title: 'Noticia', body: 'Contenido' } });
    expect(news.status).toBe(201);
    expect(news.body.recipients).toBe(0);

    const notOptedIn = await call('POST', 'notifications/broadcast', { token: editor.token, body: { topic: 'EVENTS', title: 'Recordatorio', body: 'Mañana hay reunión' } });
    expect(notOptedIn.body.recipients).toBe(0);

    expect((await call('PATCH', 'users/me/preferences', { token: user.token, body: { events: true } })).status).toBe(200);
    const optedIn = await call('POST', 'notifications/broadcast', { token: editor.token, body: { topic: 'EVENTS', title: 'Recordatorio', body: 'Mañana hay reunión' } });
    expect(optedIn.status).toBe(201);
    expect(optedIn.body.recipients).toBe(1);
  });

  it('registra suscripciones Web Push del navegador y las da de baja', async () => {
    const user = await login('push@ttl.test');
    const subscription = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
      keys: { p256dh: 'BOr_clave_publica_de_prueba', auth: 'secreto_auth' },
    };
    expect((await call('POST', 'notifications/devices', { token: user.token, body: { platform: 'WEB', subscription } })).status).toBe(201);
    const row = await prisma.pushToken.findUniqueOrThrow({ where: { token: subscription.endpoint } });
    expect(row).toMatchObject({ platform: 'WEB', p256dh: subscription.keys.p256dh, auth: subscription.keys.auth });

    expect((await call('POST', 'notifications/devices', { token: user.token, body: { platform: 'WEB', subscription: { ...subscription, endpoint: 'http://inseguro' } } })).status).toBe(400);
    expect((await call('DELETE', 'notifications/devices', { token: user.token, body: { token: subscription.endpoint } })).status).toBe(204);
    expect(await prisma.pushToken.count({ where: { token: subscription.endpoint } })).toBe(0);
  });

  it('nunca difunde notificaciones de oración', async () => {
    const editor = await login('editor-push@ttl.test');
    expect((await call('POST', 'notifications/broadcast', { token: editor.token, body: { topic: 'PRAYER', title: 'Oración', body: 'Texto' } })).status).toBe(400);
  });
});

describe('contenido', () => {
  it('el editor crea, publica y despublica una prédica; el público sólo ve la publicada', async () => {
    const editor = await login('edi@ttl.test');
    const created = await call('POST', 'sermons', {
      token: editor.token,
      body: {
        title: 'Prédica nueva',
        series: 'Serie',
        speaker: 'Orador',
        date: '2026-12-06',
        summary: 'Resumen',
        tags: ['fe', 'esperanza'],
        videoUrl: 'https://www.youtube.com/watch?v=abc',
      },
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ status: 'DRAFT', tags: ['fe', 'esperanza'] });
    expect((await call('GET', `sermons/${created.body.id}`)).status).toBe(404);

    expect((await call('POST', `sermons/${created.body.id}/publish`, { token: editor.token, body: { notify: false } })).status).toBe(201);
    const byTag = await call('GET', 'sermons?tag=esperanza');
    expect(byTag.body.map((s: { id: string }) => s.id)).toContain(created.body.id);

    expect((await call('POST', `sermons/${created.body.id}/unpublish`, { token: editor.token })).status).toBe(201);
    expect((await call('GET', `sermons/${created.body.id}`)).status).toBe(404);
  });
});
