import { RoleName } from '@/server/enums';
import { organizedBy } from '@/server/events';
import { route } from '@/server/http';

// Actividades que organizo (líderes). Nuevo en la versión Next.js.
export const GET = route({ roles: [RoleName.LIDER] }, async ({ user }) => organizedBy(user!.id));
