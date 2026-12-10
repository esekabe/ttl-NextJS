import type { Metadata } from 'next';

import { LiveForm } from '@/components/admin/misc';
import { Forbidden, PageTitle } from '@/components/ui';
import { getLive } from '@/server/content';
import { RoleName } from '@/server/enums';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'En vivo' };

export default async function EnVivoAdmin() {
  const { allowed } = await requireRole('/admin/en-vivo', [RoleName.EDITOR, RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión" subtitle='Al activarla, el inicio muestra el aviso "EN VIVO" con el enlace indicado.'>Transmisión en vivo</PageTitle>
      <LiveForm initial={await getLive()} />
    </div>
  );
}
