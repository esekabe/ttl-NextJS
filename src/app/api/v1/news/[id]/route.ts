import { getNews, updateNews } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, UpdateNewsInput } from '@/server/validation';

type Params = { id: string };

// Detalle de una noticia publicada.
export const GET = route<Params>({ access: 'public' }, async ({ user, params }) => getNews(user, uuidParam(params.id)));

// Editar una noticia.
export const PATCH = route<Params>({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, params, json }) =>
  updateNews(user!, uuidParam(params.id), parse(UpdateNewsInput, await json())),
);
