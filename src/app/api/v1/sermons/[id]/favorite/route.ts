import { addFavorite, removeFavorite } from '@/server/content';
import { route, uuidParam } from '@/server/http';

type Params = { id: string };

// Marcar como favorita.
export const POST = route<Params>({}, async ({ user, params }) => addFavorite(user!.id, uuidParam(params.id)));

// Quitar de favoritos.
export const DELETE = route<Params>({}, async ({ user, params }) => removeFavorite(user!.id, uuidParam(params.id)));
