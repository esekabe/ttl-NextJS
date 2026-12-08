import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { updateStatus } from '@/server/prayer';
import { parse, UpdatePrayerStatusInput } from '@/server/validation';

// Actualizar el seguimiento de una petición asignada (sólo el pastoral asignado).
export const PATCH = route<{ id: string }>({ roles: [RoleName.PASTORAL] }, async ({ user, params, json }) =>
  updateStatus(user!, uuidParam(params.id), parse(UpdatePrayerStatusInput, await json())),
);
