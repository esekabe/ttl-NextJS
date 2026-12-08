import { createNews, listNews } from '@/server/content';
import { RoleName } from '@/server/enums';
import { route } from '@/server/http';
import { CreateNewsInput, PaginationQuery, parse } from '@/server/validation';

// Noticias publicadas (editores ven también borradores).
export const GET = route({ access: 'public' }, async ({ user, query }) => listNews(user, parse(PaginationQuery, query())));

// Crear una noticia (borrador).
export const POST = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, json }) =>
  createNews(user!, parse(CreateNewsInput, await json())),
);
