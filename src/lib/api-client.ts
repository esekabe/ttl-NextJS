'use client';

// Cliente HTTP del navegador para /api/v1. La sesión viaja en la cookie httpOnly (no hay token en JS).

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const TIMEOUT_MS = 15000;

export async function api<T>(path: string, options: { method?: Method; body?: unknown } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'x-ttl-client': 'web',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.');
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, readMessage(payload, response.status));
  return payload as T;
}

// La API responde con un mensaje o con una lista de mensajes de validación.
function readMessage(payload: unknown, status: number): string {
  const message = (payload as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (typeof message === 'string') return message;
  if (status === 401) return 'Tu sesión venció. Volvé a ingresar.';
  if (status === 429) return 'Hay demasiados intentos. Esperá un momento y volvé a probar.';
  return 'Ocurrió un error inesperado. Intentá de nuevo.';
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Ocurrió un error inesperado. Intentá de nuevo.';
}
