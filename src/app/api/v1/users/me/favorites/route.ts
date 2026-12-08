import { route } from '@/server/http';
import { favorites } from '@/server/users';

// Mis prédicas favoritas.
export const GET = route({}, async ({ user }) => favorites(user!.id));
