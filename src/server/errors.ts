// Errores HTTP con el mismo formato de respuesta que NestJS:
// { statusCode, message, error } — message puede ser texto o lista (errores de validación).

const REASONS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: string | string[] | Record<string, unknown>,
  ) {
    super(typeof body === 'string' ? body : Array.isArray(body) ? body.join(' ') : String(body.message ?? REASONS[status]));
    this.name = 'HttpError';
  }

  toJSON(): Record<string, unknown> {
    if (typeof this.body === 'object' && !Array.isArray(this.body)) return { statusCode: this.status, ...this.body };
    return { statusCode: this.status, message: this.body, error: REASONS[this.status] ?? 'Error' };
  }
}

export const BadRequest = (message: string | string[]) => new HttpError(400, message);
export const Unauthorized = (message = 'Se requiere iniciar sesión.') => new HttpError(401, message);
export const Forbidden = (message = 'No tenés permisos para realizar esta acción.') => new HttpError(403, message);
export const NotFound = (message: string) => new HttpError(404, message);
export const Conflict = (message: string) => new HttpError(409, message);
