import { NextResponse } from 'next/server';

import { logout } from '@/server/auth';
import { route } from '@/server/http';
import { clearSessionCookie } from '@/server/session-cookie';

// Cerrar la sesión actual.
export const POST = route({}, async ({ sessionToken }) => {
  if (sessionToken) await logout(sessionToken);
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);
  return response;
});
