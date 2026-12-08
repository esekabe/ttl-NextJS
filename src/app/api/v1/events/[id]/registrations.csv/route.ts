import { RoleName } from '@/server/enums';
import { attendeesCsv } from '@/server/events';
import { route, uuidParam } from '@/server/http';

// Exportar inscriptos en CSV (sólo organizadores autorizados).
export const GET = route<{ id: string }>({ roles: [RoleName.EDITOR, RoleName.ADMIN, RoleName.LIDER] }, async ({ user, params }) => {
  const id = uuidParam(params.id);
  const csv = await attendeesCsv(user!, id);
  // BOM para que Excel reconozca los acentos.
  return new Response(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="inscriptos-${id}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
