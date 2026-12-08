import { listAudit } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { AuditQuery, parse } from '@/server/validation';

// Registro de auditoría.
export const GET = route({ roles: [RoleName.ADMIN] }, async ({ query }) => listAudit(parse(AuditQuery, query())));
