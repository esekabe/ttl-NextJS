import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { assign } from '@/server/prayer';
import { AssignPrayerInput, parse } from '@/server/validation';

// Asignar una petición a un pastoral (no expone el texto).
export const POST = route<{ id: string }>({ roles: [RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { pastoralUserId } = parse(AssignPrayerInput, await json());
  return assign(user!, uuidParam(params.id), pastoralUserId);
});
