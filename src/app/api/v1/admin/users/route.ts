import { listUsers } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { ListUsersQuery, parse } from '@/server/validation';

// Listar usuarios con sus roles.
export const GET = route({ roles: [RoleName.ADMIN] }, async ({ query }) => listUsers(parse(ListUsersQuery, query())));
