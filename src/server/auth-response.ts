import 'server-only';

import { NextResponse, type NextRequest } from 'next/server';

import type { SessionResult } from './auth';
import { setSessionCookie } from './session-cookie';

// La app web (header x-ttl-client: web) recibe la sesión sólo como cookie httpOnly: el token no queda
// al alcance de JavaScript. Otros clientes (app nativa, curl) reciben el token en el cuerpo, como antes.
export function sessionResponse(req: NextRequest, session: SessionResult, status: number): NextResponse {
  const isWeb = req.headers.get('x-ttl-client') === 'web';
  const body = isWeb
    ? { expiresAt: session.expiresAt, user: session.user }
    : { token: session.token, expiresAt: session.expiresAt, user: session.user };
  const response = NextResponse.json(body, { status });
  if (isWeb) setSessionCookie(response, session.token, session.expiresAt);
  return response;
}

export function appUrl(req: NextRequest): string {
  return process.env.APP_URL ?? req.nextUrl.origin;
}
