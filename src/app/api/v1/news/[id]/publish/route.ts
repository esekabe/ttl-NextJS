import { publishNews } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, PublishInput } from '@/server/validation';

// Publicar una noticia (opcionalmente notifica).
export const POST = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { notify } = parse(PublishInput, await json());
  return publishNews(user!, uuidParam(params.id), notify);
});
