import { setRoles } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, SetRolesInput } from '@/server/validation';

// Reemplazar los roles de un usuario.
export const PUT = route<{ id: string }>({ roles: [RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { roles } = parse(SetRolesInput, await json());
  return setRoles(user!, uuidParam(params.id), roles);
});
