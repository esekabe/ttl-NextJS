import { NextRequest } from 'next/server';

// Cliente de pruebas: resuelve una ruta de /api/v1 al route handler de src/app/api/v1 y lo invoca
// con un NextRequest real (mismo código que corre en producción, sin levantar el servidor).

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type Module = Partial<Record<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', Handler>>;

const ROUTES: [string, () => Promise<unknown>][] = [
  ['health', () => import('@/app/api/v1/health/route')],
  ['auth/register', () => import('@/app/api/v1/auth/register/route')],
  ['auth/login', () => import('@/app/api/v1/auth/login/route')],
  ['auth/logout', () => import('@/app/api/v1/auth/logout/route')],
  ['auth/me', () => import('@/app/api/v1/auth/me/route')],
  ['auth/password/forgot', () => import('@/app/api/v1/auth/password/forgot/route')],
  ['auth/password/reset', () => import('@/app/api/v1/auth/password/reset/route')],
  ['events', () => import('@/app/api/v1/events/route')],
  ['events/[id]', () => import('@/app/api/v1/events/[id]/route')],
  ['events/[id]/registration', () => import('@/app/api/v1/events/[id]/registration/route')],
  ['events/[id]/registrations', () => import('@/app/api/v1/events/[id]/registrations/route')],
  ['events/[id]/registrations.csv', () => import('@/app/api/v1/events/[id]/registrations.csv/route')],
  ['users/me', () => import('@/app/api/v1/users/me/route')],
  ['users/me/preferences', () => import('@/app/api/v1/users/me/preferences/route')],
  ['users/me/registrations', () => import('@/app/api/v1/users/me/registrations/route')],
  ['users/me/organized-events', () => import('@/app/api/v1/users/me/organized-events/route')],
  ['users/me/favorites', () => import('@/app/api/v1/users/me/favorites/route')],
  ['users/me/data-requests', () => import('@/app/api/v1/users/me/data-requests/route')],
  ['sermons', () => import('@/app/api/v1/sermons/route')],
  ['sermons/[id]', () => import('@/app/api/v1/sermons/[id]/route')],
  ['sermons/[id]/publish', () => import('@/app/api/v1/sermons/[id]/publish/route')],
  ['sermons/[id]/unpublish', () => import('@/app/api/v1/sermons/[id]/unpublish/route')],
  ['sermons/[id]/favorite', () => import('@/app/api/v1/sermons/[id]/favorite/route')],
  ['news', () => import('@/app/api/v1/news/route')],
  ['news/[id]', () => import('@/app/api/v1/news/[id]/route')],
  ['news/[id]/publish', () => import('@/app/api/v1/news/[id]/publish/route')],
  ['live', () => import('@/app/api/v1/live/route')],
  ['prayer/slots', () => import('@/app/api/v1/prayer/slots/route')],
  ['prayer/requests', () => import('@/app/api/v1/prayer/requests/route')],
  ['prayer/requests/mine', () => import('@/app/api/v1/prayer/requests/mine/route')],
  ['prayer/requests/[id]/consent', () => import('@/app/api/v1/prayer/requests/[id]/consent/route')],
  ['prayer/requests/[id]/status', () => import('@/app/api/v1/prayer/requests/[id]/status/route')],
  ['prayer/requests/[id]/assign', () => import('@/app/api/v1/prayer/requests/[id]/assign/route')],
  ['prayer/inbox', () => import('@/app/api/v1/prayer/inbox/route')],
  ['notifications/devices', () => import('@/app/api/v1/notifications/devices/route')],
  ['notifications/broadcast', () => import('@/app/api/v1/notifications/broadcast/route')],
  ['notifications/history', () => import('@/app/api/v1/notifications/history/route')],
  ['admin/users', () => import('@/app/api/v1/admin/users/route')],
  ['admin/users/[id]/roles', () => import('@/app/api/v1/admin/users/[id]/roles/route')],
  ['admin/users/[id]/status', () => import('@/app/api/v1/admin/users/[id]/status/route')],
  ['admin/prayer/requests', () => import('@/app/api/v1/admin/prayer/requests/route')],
  ['admin/data-requests', () => import('@/app/api/v1/admin/data-requests/route')],
  ['admin/data-requests/[id]', () => import('@/app/api/v1/admin/data-requests/[id]/route')],
  ['admin/audit-logs', () => import('@/app/api/v1/admin/audit-logs/route')],
  ['admin/dashboard', () => import('@/app/api/v1/admin/dashboard/route')],
  ['cron/reminders', () => import('@/app/api/v1/cron/reminders/route')],
];

function resolve(path: string): { load: () => Promise<unknown>; params: Record<string, string> } {
  const segments = path.split('?')[0].replace(/^\/+/, '').split('/');
  for (const [pattern, load] of ROUTES) {
    const parts = pattern.split('/');
    if (parts.length !== segments.length) continue;
    const params: Record<string, string> = {};
    // Los segmentos fijos tienen prioridad: "requests/mine" no debe tomarse como "requests/[id]".
    const ok = parts.every((part, i) => {
      if (part.startsWith('[')) {
        params[part.slice(1, -1)] = decodeURIComponent(segments[i]);
        return true;
      }
      return part === segments[i];
    });
    if (ok) return { load, params };
  }
  throw new Error(`Ruta sin handler en las pruebas: ${path}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- respuestas JSON arbitrarias en las pruebas
export interface TestResponse<T = any> {
  status: number;
  body: T;
  text: string;
  headers: Headers;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- respuestas JSON arbitrarias en las pruebas
export async function call<T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  options: { token?: string; body?: unknown; headers?: Record<string, string>; cookie?: string } = {},
): Promise<TestResponse<T>> {
  const { load, params } = resolve(path);
  const handler = ((await load()) as Module)[method];
  if (!handler) return { status: 405, body: null as T, text: '', headers: new Headers() };
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  if (options.cookie) headers.cookie = `ttl_session=${options.cookie}`;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  const req = new NextRequest(`http://localhost:3000/api/v1/${path.replace(/^\/+/, '')}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const res = await handler(req, { params: Promise.resolve(params) });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body: body as T, text, headers: res.headers };
}
