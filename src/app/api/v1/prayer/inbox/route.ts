import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { inbox } from '@/server/prayer';

// Bandeja pastoral: sólo peticiones asignadas a mí.
export const GET = route({ roles: [RoleName.PASTORAL] }, async ({ user }) => inbox(user!));
