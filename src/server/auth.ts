import { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import { generateSessionToken, hashPassword, hashSessionToken, verifyPassword } from './crypto';
import { ensureRoles, prisma } from './db';
import { BadRequest, Conflict, Unauthorized } from './errors';
import { RoleName } from './enums';
import { sendMail } from './mail';

const DUMMY_HASH = 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA';
const RESET_TTL_MINUTES = 30;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: RoleName[];
}

export interface SessionResult {
  token: string;
  expiresAt: Date;
  user: AuthUser;
}

export function hasRole(user: AuthUser | null | undefined, ...roles: RoleName[]): boolean {
  return !!user && roles.some((role) => user.roles.includes(role));
}

function sessionTtlDays(): number {
  const ttl = Number(process.env.SESSION_TTL_DAYS ?? 30);
  if (!Number.isFinite(ttl) || ttl < 1 || ttl > 365) throw new Error('SESSION_TTL_DAYS debe estar entre 1 y 365.');
  return ttl;
}

export async function register(
  input: { name: string; email: string; password: string },
  userAgent?: string | null,
): Promise<SessionResult> {
  await ensureRoles();
  const passwordHash = await hashPassword(input.password);

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        preferences: { create: {} },
        roles: { create: { role: { connect: { name: RoleName.USUARIO } } } },
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw Conflict('Ya existe una cuenta con ese email.');
    }
    throw error;
  }

  await recordAudit({ actorId: userId, action: 'auth.register', entity: 'user', entityId: userId });
  return createSession(userId, userAgent);
}

export async function login(input: { email: string; password: string }, userAgent?: string | null): Promise<SessionResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  // Se verifica siempre una contraseña para no revelar si el email existe por tiempo de respuesta.
  const valid = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid || !user.isActive || user.deletedAt) {
    throw Unauthorized('Email o contraseña incorrectos.');
  }

  await recordAudit({ actorId: user.id, action: 'auth.login', entity: 'user', entityId: user.id });
  return createSession(user.id, userAgent);
}

// Siempre responde igual, exista o no la cuenta, para no revelar qué emails están registrados.
export async function requestPasswordReset(email: string, appUrl: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive || user.deletedAt) return;

  const token = generateSessionToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000),
    },
  });

  const base = process.env.RESET_URL_BASE ?? `${appUrl.replace(/\/$/, '')}/restablecer?token=`;
  await sendMail({
    to: user.email,
    subject: 'Recuperá tu contraseña de TTL Comunidad',
    text:
      `Hola ${user.name}, recibimos un pedido para cambiar tu contraseña.\n\n` +
      `Abrí este enlace para elegir una nueva:\n${base}${token}\n\n` +
      `El enlace vence en ${RESET_TTL_MINUTES} minutos y sólo se puede usar una vez. ` +
      `Si no fuiste vos, podés ignorar este correo: tu contraseña no cambia.`,
  });
  await recordAudit({ actorId: user.id, action: 'auth.password.reset_requested', entity: 'user', entityId: user.id });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const invalid = BadRequest('El enlace no es válido o ya venció. Pedí uno nuevo.');
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashSessionToken(token) } });
  if (!row || row.usedAt || row.expiresAt <= new Date()) throw invalid;

  // Reclamo atómico: dos envíos simultáneos del mismo enlace no pueden usarlo los dos.
  const claimed = await prisma.passwordResetToken.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  if (claimed.count === 0) throw invalid;

  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
    // Al cambiar la contraseña se cierran todas las sesiones existentes.
    prisma.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  await recordAudit({ actorId: row.userId, action: 'auth.password.reset', entity: 'user', entityId: row.userId });
}

export async function logout(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function validateSessionToken(token: string): Promise<AuthUser | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { include: { roles: { include: { role: true } } } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;

  const { user } = session;
  if (!user.isActive || user.deletedAt) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roles: user.roles.map((link) => link.role.name as RoleName),
  };
}

export async function profile(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      createdAt: true,
      roles: { select: { role: { select: { name: true } } } },
      preferences: { select: { events: true, sermons: true, news: true, prayer: true } },
    },
  });
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    createdAt: user.createdAt,
    roles: user.roles.map((link) => link.role.name as RoleName),
    notificationPreferences: user.preferences,
  };
}

async function createSession(userId: string, userAgent?: string | null): Promise<SessionResult> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + sessionTtlDays() * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { userId, tokenHash: hashSessionToken(token), expiresAt, userAgent: userAgent?.slice(0, 255) },
  });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });
  return {
    token,
    expiresAt,
    user: { id: user.id, email: user.email, name: user.name, roles: user.roles.map((link) => link.role.name as RoleName) },
  };
}
