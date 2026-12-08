import { login } from '@/server/auth';
import { sessionResponse } from '@/server/auth-response';
import { route } from '@/server/http';
import { LoginInput, parse } from '@/server/validation';

// Iniciar sesión. La web recibe una cookie httpOnly; otros clientes, un token Bearer.
export const POST = route({ access: 'public', rateLimit: { limit: 10, windowMs: 60_000 } }, async ({ req, json }) => {
  const input = parse(LoginInput, await json());
  const session = await login(input, req.headers.get('user-agent'));
  return sessionResponse(req, session, 200);
});
