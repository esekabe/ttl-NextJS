import { resetPassword } from '@/server/auth';
import { route } from '@/server/http';
import { parse, ResetPasswordInput } from '@/server/validation';

// Elegir una nueva contraseña con el enlace recibido (cierra todas las sesiones).
export const POST = route({ access: 'public', rateLimit: { limit: 10, windowMs: 60_000 } }, async ({ json }) => {
  const input = parse(ResetPasswordInput, await json());
  await resetPassword(input.token, input.password);
  return undefined;
});
