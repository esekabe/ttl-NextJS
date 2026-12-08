import { unpublishSermon } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';

// Despublicar una prédica.
export const POST = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params }) =>
  unpublishSermon(user!, uuidParam(params.id)),
);
