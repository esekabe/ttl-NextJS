import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { validateSessionToken, type AuthUser } from './auth';
import type { RoleName } from './enums';
import { SESSION_COOKIE } from './session-cookie';

// Sesión para Server Components y layouts (lee la cookie httpOnly). Se resuelve una vez por request.
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return validateSessionToken(token);
});

// Para páginas que requieren sesión: si no hay, manda a ingresar y vuelve después.
export async function requireUser(next: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return user;
}

// Para páginas del panel: exige sesión y devuelve si tiene alguno de los roles indicados.
// La página muestra "sin acceso" si no los tiene; la API vuelve a verificar cada acción.
export async function requireRole(next: string, roles: RoleName[]): Promise<{ user: AuthUser; allowed: boolean }> {
  const user = await requireUser(next);
  return { user, allowed: roles.some((role) => user.roles.includes(role)) };
}
