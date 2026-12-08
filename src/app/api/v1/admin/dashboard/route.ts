import { dashboard } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';

// Indicadores agregados (sin datos sensibles).
export const GET = route({ roles: [RoleName.ADMIN] }, async () => dashboard());
