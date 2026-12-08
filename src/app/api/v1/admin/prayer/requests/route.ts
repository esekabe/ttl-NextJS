import { listPrayerRequests } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { ListPrayerAdminQuery, parse } from '@/server/validation';

// Peticiones de oración sin texto, para asignarlas a un pastoral.
export const GET = route({ roles: [RoleName.ADMIN] }, async ({ query }) => listPrayerRequests(parse(ListPrayerAdminQuery, query())));
