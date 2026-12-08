import { cancelRegistration, registerForEvent } from '@/server/events';
import { route, uuidParam } from '@/server/http';

type Params = { id: string };

// Inscribirse a una actividad (idempotente, respeta cupos).
export const POST = route<Params>({}, async ({ user, params }) => registerForEvent(uuidParam(params.id), user!.id));

// Cancelar la inscripción y liberar el cupo.
export const DELETE = route<Params>({}, async ({ user, params }) => cancelRegistration(uuidParam(params.id), user!.id));
