import { profile } from '@/server/auth';
import { route } from '@/server/http';
import { updateProfile } from '@/server/users';
import { parse, UpdateProfileInput } from '@/server/validation';

// Mi perfil.
export const GET = route({}, async ({ user }) => profile(user!.id));

// Actualizar nombre y teléfono.
export const PATCH = route({}, async ({ user, json }) => updateProfile(user!.id, parse(UpdateProfileInput, await json())));
