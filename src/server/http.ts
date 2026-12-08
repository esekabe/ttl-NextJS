import 'server-only';

import { NextResponse, type NextRequest } from 'next/server';

import { validateSessionToken, type AuthUser } from './auth';
import { Forbidden, HttpError, Unauthorized } from './errors';
import type { RoleName } from './enums';
import { SESSION_COOKIE } from './session-cookie';
import { parseUuid } from './validation';

// Reemplaza a los guards, pipes y filtros de NestJS para los route handlers de /api/v1.
//
// Autenticación (equivalente al AuthGuard global):
// - Header "Authorization: Bearer <token>" (app nativa u otros clientes). Si llega, debe ser válido.
// - Cookie httpOnly de sesión (la propia app web). Si está vencida, en rutas públicas se ignora.
// Roles (equivalente a RolesGuard): opción `roles`.

type Access = 'public' | 'user';

interface RouteOptions {
  access?: Access;
  roles?: RoleName[];
  /** Código de éxito. Por defecto, como NestJS: 201 para POST y 200 para el resto (204 si no hay cuerpo). */
  status?: number;
  /** Límite de intentos por IP para esta ruta (además del límite general). */
  rateLimit?: { limit: number; windowMs: number };
}

export interface RouteContext<P> {
  req: NextRequest;
  params: P;
  user: AuthUser | null;
  /** Token de la sesión actual (Bearer o cookie). */
  sessionToken: string | null;
  json(): Promise<unknown>;
  query(): Record<string, string>;
}

type Handler<P> = (ctx: RouteContext<P>) => Promise<unknown>;

export function route<P extends Record<string, string> = Record<string, never>>(options: RouteOptions, handler: Handler<P>) {
  return async (req: NextRequest, context: { params: Promise<P> }): Promise<Response> => {
    try {
      const ip = clientIp(req);
      rateLimit(`global:${ip}`, 120, 60_000);
      if (options.rateLimit) rateLimit(`${req.method}:${req.nextUrl.pathname}:${ip}`, options.rateLimit.limit, options.rateLimit.windowMs);

      const { user, token, viaCookie, staleCookie } = await authenticate(req);
      const access = options.access ?? 'user';
      if (access === 'user' && !user) throw Unauthorized();
      if (options.roles?.length) {
        if (!user) throw Unauthorized();
        if (!options.roles.some((role) => user.roles.includes(role))) throw Forbidden();
      }
      if (viaCookie && !isSafeMethod(req.method)) assertSameOrigin(req);

      const params = ((await context.params) ?? {}) as P;
      const result = await handler({
        req,
        params,
        user,
        sessionToken: token,
        json: () => readJson(req),
        query: () => Object.fromEntries(req.nextUrl.searchParams.entries()),
      });

      const response =
        result instanceof Response
          ? result
          : result === undefined
            ? new NextResponse(null, { status: 204 })
            : NextResponse.json(result, { status: options.status ?? (req.method === 'POST' ? 201 : 200) });
      if (staleCookie && response instanceof NextResponse) response.cookies.delete(SESSION_COOKIE);
      return response;
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export function uuidParam(value: string): string {
  return parseUuid(value);
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return NextResponse.json(error.toJSON(), { status: error.status });
  if (error instanceof SyntaxError) {
    return NextResponse.json({ statusCode: 400, message: 'El cuerpo de la solicitud no es JSON válido.', error: 'Bad Request' }, { status: 400 });
  }
  // Nunca se registran cuerpos de solicitudes (pueden contener peticiones de oración o contraseñas).
  console.error(`Error no controlado en la API: ${(error as Error)?.name ?? 'desconocido'} ${(error as Error)?.message ?? ''}`.slice(0, 500));
  return NextResponse.json({ statusCode: 500, message: 'Ocurrió un error inesperado. Intentá de nuevo.', error: 'Internal Server Error' }, { status: 500 });
}

async function authenticate(req: NextRequest) {
  const header = req.headers.get('authorization');
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const user = token ? await validateSessionToken(token) : null;
    if (!user) throw Unauthorized('La sesión no es válida o expiró. Volvé a ingresar.');
    return { user, token, viaCookie: false, staleCookie: false };
  }
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie) {
    const user = await validateSessionToken(cookie);
    if (user) return { user, token: cookie, viaCookie: true, staleCookie: false };
    return { user: null, token: null, viaCookie: false, staleCookie: true };
  }
  return { user: null, token: null, viaCookie: false, staleCookie: false };
}

async function readJson(req: NextRequest): Promise<unknown> {
  const raw = await req.text();
  if (!raw.trim()) return {};
  return JSON.parse(raw) as unknown;
}

function isSafeMethod(method: string): boolean {
  return method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
}

// Protección CSRF para la cookie de sesión (además de SameSite=Lax): las escrituras deben venir del mismo sitio.
function assertSameOrigin(req: NextRequest): void {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') throw Forbidden('Origen no permitido.');
  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
    if (!host || new URL(origin).host !== host) throw Forbidden('Origen no permitido.');
  }
}

// ---- Límite de intentos en memoria (equivalente a @nestjs/throttler). ----
// Con varias instancias conviene moverlo a Redis (ver README).

const globalForLimits = globalThis as unknown as { ttlRateLimits?: Map<string, { count: number; resetAt: number }> };
const buckets = (globalForLimits.ttlRateLimits ??= new Map());

function rateLimit(key: string, limit: number, windowMs: number): void {
  if (process.env.NODE_ENV === 'test') return;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) throw new HttpError(429, 'Hay demasiados intentos. Esperá un momento y volvé a probar.');
}

function clientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
}

export function resetRateLimits(): void {
  buckets.clear();
}
