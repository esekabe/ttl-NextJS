import type { NextResponse } from 'next/server';

// Cookie de sesión de la app web: httpOnly (JavaScript no puede leerla), SameSite=Lax y Secure en producción.
// En la base sólo se guarda el hash SHA-256 del token.
export const SESSION_COOKIE = 'ttl_session';

export function setSessionCookie(response: NextResponse, token: string, expiresAt: Date): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}
