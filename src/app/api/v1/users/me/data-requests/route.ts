import { route } from '@/server/http';
import { createDataRequest, dataRequests } from '@/server/users';
import { DataRequestInput, parse } from '@/server/validation';

// Mis solicitudes de exportación o eliminación de datos.
export const GET = route({}, async ({ user }) => dataRequests(user!.id));

// Solicitar exportación o eliminación de mis datos (Ley 25.326).
export const POST = route({}, async ({ user, json }) => {
  const input = parse(DataRequestInput, await json());
  return createDataRequest(user!.id, input.kind);
});
