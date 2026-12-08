import { route } from '@/server/http';
import { myRequests } from '@/server/prayer';

// Mis peticiones y su estado.
export const GET = route({}, async ({ user }) => myRequests(user!.id));
