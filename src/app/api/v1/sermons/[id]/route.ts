import { getSermon, updateSermon } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, UpdateSermonInput } from '@/server/validation';

type Params = { id: string };

// Detalle de una prédica.
export const GET = route<Params>({ access: 'public' }, async ({ user, params }) => getSermon(user, uuidParam(params.id)));

// Editar una prédica.
export const PATCH = route<Params>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params, json }) =>
  updateSermon(user!, uuidParam(params.id), parse(UpdateSermonInput, await json())),
);
