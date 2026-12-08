import { setStatus } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, SetUserStatusInput } from '@/server/validation';

// Activar o desactivar una cuenta (desactivar cierra sus sesiones).
export const PATCH = route<{ id: string }>({ roles: [RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { isActive } = parse(SetUserStatusInput, await json());
  return setStatus(user!, uuidParam(params.id), isActive);
});
