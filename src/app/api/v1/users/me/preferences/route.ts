import { route } from '@/server/http';
import { getPreferences, updatePreferences } from '@/server/users';
import { parse, UpdatePreferencesInput } from '@/server/validation';

// Preferencias de notificaciones (opt-in: todas arrancan desactivadas).
export const GET = route({}, async ({ user }) => getPreferences(user!.id));

export const PATCH = route({}, async ({ user, json }) => updatePreferences(user!.id, parse(UpdatePreferencesInput, await json())));
