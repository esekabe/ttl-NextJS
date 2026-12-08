import { getLive, setLive } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { parse, SetLiveInput } from '@/server/validation';

// Estado de la transmisión en vivo (enlace configurado).
export const GET = route({ access: 'public' }, async () => getLive());

// Activar, desactivar o cambiar el enlace de la transmisión en vivo.
export const PUT = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, json }) =>
  setLive(user!, parse(SetLiveInput, await json())),
);
