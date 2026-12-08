import { publishSermon } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, PublishInput } from '@/server/validation';

// Publicar una prédica (opcionalmente notifica).
export const POST = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { notify } = parse(PublishInput, await json());
  return publishSermon(user!, uuidParam(params.id), notify);
});
