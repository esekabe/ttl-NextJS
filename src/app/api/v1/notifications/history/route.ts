import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { history } from '@/server/notifications';
import { PaginationQuery, parse } from '@/server/validation';

// Historial de notificaciones enviadas (sin datos personales).
export const GET = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ query }) => history(parse(PaginationQuery, query())));
