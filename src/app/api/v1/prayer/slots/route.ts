import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { createSlot, listSlots } from '@/server/prayer';
import { CreatePrayerSlotInput, parse } from '@/server/validation';

// Horarios publicados de la Casa de Oración.
export const GET = route({ access: 'public' }, async () => listSlots());

// Publicar un horario de oración.
export const POST = route({ roles: [RoleName.ADMIN] }, async ({ user, json }) =>
  createSlot(user!, parse(CreatePrayerSlotInput, await json())),
);
