import { RoleName } from '@/server/enums';
import { attendees } from '@/server/events';
import { route, uuidParam } from '@/server/http';

// Lista de inscriptos (sólo organizadores autorizados).
export const GET = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN, RoleName.LIDER] }, async ({ user, params }) =>
  attendees(user!, uuidParam(params.id)),
);
