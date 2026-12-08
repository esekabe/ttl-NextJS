import { requestPasswordReset } from '@/server/auth';
import { appUrl } from '@/server/auth-response';
import { route } from '@/server/http';
import { ForgotPasswordInput, parse } from '@/server/validation';

// Pedir un enlace para recuperar la contraseña (respuesta siempre igual).
export const POST = route(
  { access: 'public', status: 202, rateLimit: { limit: 3, windowMs: 60_000 } },
  async ({ req, json }) => {
    const { email } = parse(ForgotPasswordInput, await json());
    await requestPasswordReset(email, appUrl(req));
    return { message: 'Si el email está registrado, te enviamos un enlace para recuperar tu contraseña.' };
  },
);
