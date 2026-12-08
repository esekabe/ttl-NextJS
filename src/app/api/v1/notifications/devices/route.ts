import { z } from 'zod';

import { route } from '@/server/http';
import { registerDevice, removeDevice } from '@/server/notifications';
import { parse, RegisterDeviceInput } from '@/server/validation';

// Registrar el dispositivo push del usuario: token de Expo (app nativa) o suscripción Web Push (navegador).
export const POST = route({}, async ({ user, json }) => registerDevice(user!.id, parse(RegisterDeviceInput, await json())));

// Dar de baja un dispositivo indicando el token en el cuerpo (útil para endpoints Web Push, que son URLs).
export const DELETE = route({}, async ({ user, json }) => {
  const { token } = parse(z.strictObject({ token: z.string().min(1).max(1000) }), await json());
  await removeDevice(user!.id, token);
  return undefined;
});
