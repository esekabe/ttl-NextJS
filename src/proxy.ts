import { NextResponse, type NextRequest } from 'next/server';

import { isPublicPage } from '@/lib/public-pages';

// Dos tareas antes de cada pedido:
// 1. Páginas: la app exige sesión. Sin cookie de sesión, se redirige a /ingresar (y luego se vuelve a la página pedida).
//    El layout raíz vuelve a validar la sesión en el servidor (por ejemplo, si la cookie venció).
// 2. /api/v1: CORS para clientes en otro origen (reemplaza a app.enableCors de NestJS). La API conserva sus
//    endpoints públicos; la propia app web no necesita CORS.

const SESSION_COOKIE = 'ttl_session';

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function allowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  const configured = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  if (configured.includes(origin)) return origin;
  if (process.env.NODE_ENV !== 'production' && LOCAL_ORIGIN.test(origin)) return origin;
  return null;
}

function api(request: NextRequest) {
  const origin = allowedOrigin(request.headers.get('origin'));
  const corsHeaders: Record<string, string> = origin
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization,Content-Type,Accept',
        Vary: 'Origin',
      }
    : {};

  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }
  const response = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders)) response.headers.set(key, value);
  return response;
}

function page(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!isPublicPage(pathname) && !request.cookies.get(SESSION_COOKIE)?.value) {
    const url = request.nextUrl.clone();
    url.pathname = '/ingresar';
    url.search = pathname === '/' ? '' : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  // La ruta pedida llega al layout raíz para que pueda redirigir si la sesión resultó inválida.
  const headers = new Headers(request.headers);
  headers.set('x-ttl-path', pathname + search);
  return NextResponse.next({ request: { headers } });
}

export function proxy(request: NextRequest) {
  return request.nextUrl.pathname.startsWith('/api/') ? api(request) : page(request);
}

export const config = {
  // Todo menos archivos estáticos, el manifiesto, el service worker y los íconos.
  matcher: ['/((?!_next/static|_next/image|manifest.webmanifest|sw.js|offline.html|favicon.png|apple-touch-icon.png|icon-.*\\.png).*)'],
};
