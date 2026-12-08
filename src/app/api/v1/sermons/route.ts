import { createSermon, listSermons } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { CreateSermonInput, ListSermonsQuery, parse } from '@/server/validation';

// Biblioteca de prédicas publicadas (búsqueda y filtros por tema, serie y predicador).
export const GET = route({ access: 'public' }, async ({ user, query }) => listSermons(user, parse(ListSermonsQuery, query())));

// Crear una prédica (queda en borrador).
export const POST = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, json }) =>
  createSermon(user!, parse(CreateSermonInput, await json())),
);
