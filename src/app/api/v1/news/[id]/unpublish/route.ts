import { unpublishNews } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';

// Despublicar una noticia.
export const POST = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params }) =>
  unpublishNews(user!, uuidParam(params.id)),
);
