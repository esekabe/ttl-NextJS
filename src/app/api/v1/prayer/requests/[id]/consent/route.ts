import { route, uuidParam } from '@/server/http';
import { updateConsent } from '@/server/prayer';
import { parse, UpdateConsentInput } from '@/server/validation';

// Permitir o retirar compartir la petición con la comunidad.
export const PATCH = route<{ id: string }>({}, async ({ user, params, json }) => {
  const { shareWithCommunity } = parse(UpdateConsentInput, await json());
  return updateConsent(user!.id, uuidParam(params.id), shareWithCommunity);
});
