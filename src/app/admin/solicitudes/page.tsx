import type { Metadata } from 'next';

import { DataRequestList } from '@/components/admin/misc';
import { ChipLink, Forbidden, PageTitle } from '@/components/ui';
import { listDataRequests } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { plain } from '@/server/plain';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Solicitudes de datos' };

export default async function SolicitudesAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { allowed } = await requireRole('/admin/solicitudes', [RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const { estado } = await searchParams;
  const status = estado === 'PROCESADA' ? 'PROCESADA' : 'PENDIENTE';
  const items = await listDataRequests({ status, limit: 100 });
  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión" subtitle="Exportación o eliminación de datos según la Ley 25.326.">Solicitudes de datos</PageTitle>
      <nav aria-label="Filtrar por estado" className="flex gap-2">
        <ChipLink href="/admin/solicitudes" selected={status === 'PENDIENTE'}>
          Pendientes
        </ChipLink>
        <ChipLink href="/admin/solicitudes?estado=PROCESADA" selected={status === 'PROCESADA'}>
          Procesadas
        </ChipLink>
      </nav>
      <DataRequestList items={plain(items) as Parameters<typeof DataRequestList>[0]['items']} />
    </div>
  );
}
