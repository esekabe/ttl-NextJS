import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { broadcast } from '@/server/notifications';
import { BroadcastInput, parse } from '@/server/validation';

// Enviar una notificación a los usuarios que aceptaron ese tipo de aviso.
export const POST = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, json }) =>
  broadcast(user!.id, parse(BroadcastInput, await json())),
);
