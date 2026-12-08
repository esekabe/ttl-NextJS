import { listDataRequests } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { ListDataRequestsQuery, parse } from '@/server/validation';

// Solicitudes de exportación o eliminación de datos.
export const GET = route({ roles: [RoleName.ADMIN] }, async ({ query }) => listDataRequests(parse(ListDataRequestsQuery, query())));
