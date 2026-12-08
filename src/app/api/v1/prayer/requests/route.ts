import { route } from '@/server/http';
import { createRequest } from '@/server/prayer';
import { CreatePrayerRequestInput, parse } from '@/server/validation';

// Enviar una petición privada de oración.
export const POST = route({}, async ({ user, json }) => createRequest(user!.id, parse(CreatePrayerRequestInput, await json())));
