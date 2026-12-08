import { myRegistrations } from '@/server/events';
import { route } from '@/server/http';

// Mis inscripciones a actividades.
export const GET = route({}, async ({ user }) => myRegistrations(user!.id));
