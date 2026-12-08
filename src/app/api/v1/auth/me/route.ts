import { profile } from '@/server/auth';
import { route } from '@/server/http';

// Datos del usuario autenticado, roles y preferencias.
export const GET = route({}, async ({ user }) => profile(user!.id));
