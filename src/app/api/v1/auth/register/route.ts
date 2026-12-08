import { register } from '@/server/auth';
import { sessionResponse } from '@/server/auth-response';
import { route } from '@/server/http';
import { parse, RegisterInput } from '@/server/validation';

// Crear cuenta de usuario registrado.
export const POST = route({ access: 'public', rateLimit: { limit: 5, windowMs: 60_000 } }, async ({ req, json }) => {
  const input = parse(RegisterInput, await json());
  const session = await register(input, req.headers.get('user-agent'));
  return sessionResponse(req, session, 201);
});
