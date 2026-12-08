import { route } from '@/server/http';
import { removeDevice } from '@/server/notifications';

// Dar de baja un dispositivo (al cerrar sesión, por ejemplo).
export const DELETE = route<{ token: string }>({}, async ({ user, params }) => {
  await removeDevice(user!.id, decodeURIComponent(params.token));
  return undefined;
});
