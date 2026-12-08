import { RoleName } from '@/server/enums';
import { createEvent, listEvents } from '@/server/events';
import { route } from '@/server/http';
import { CreateEventInput, ListEventsQuery, parse } from '@/server/validation';

// Agenda pública de actividades.
export const GET = route({ access: 'public' }, async ({ query }) => listEvents(parse(ListEventsQuery, query())));

// Crear una actividad.
export const POST = route({ roles: [RoleName.EDITOR, RoleName.ADMIN] }, async ({ user, json }) =>
  createEvent(user!, parse(CreateEventInput, await json())),
);
