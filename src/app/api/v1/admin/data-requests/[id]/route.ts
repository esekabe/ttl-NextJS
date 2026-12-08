import { processDataRequest } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { route, uuidParam } from '@/server/http';
import { parse, ProcessDataRequestInput } from '@/server/validation';

// Marcar una solicitud de datos como procesada.
export const PATCH = route<{ id: string }>({ roles: [RoleName.ADMIN] }, async ({ user, params, json }) => {
  const { note } = parse(ProcessDataRequestInput, await json());
  return processDataRequest(user!, uuidParam(params.id), note);
});
