import { RoleName } from '@/server/enums';
import { getEvent, updateEvent } from '@/server/events';
import { route, uuidParam } from '@/server/http';
import { parse, UpdateEventInput } from '@/server/validation';

type Params = { id: string };

// Detalle de una actividad con cupos disponibles.
export const GET = route<Params>({ access: 'public' }, async ({ params }) => getEvent(uuidParam(params.id)));

// Modificar una actividad (líderes sólo las suyas).
export const PATCH = route<Params>({ roles: [RoleName.EDITOR, RoleName.ADMIN, RoleName.LIDER] }, async ({ user, params, json }) =>
  updateEvent(user!, uuidParam(params.id), parse(UpdateEventInput, await json())),
);
