import type { Metadata } from 'next';

import { PastoralInbox } from '@/components/client/pastoral-inbox';
import { Forbidden, PageTitle } from '@/components/ui';
import { RoleName } from '@/server/enums';
import { inbox } from '@/server/prayer';
import { plain } from '@/server/plain';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Bandeja pastoral' };

// Bandeja del equipo pastoral: sólo peticiones asignadas a la persona (la API original la tenía, la app no).
export default async function PastoralPage() {
  const { user, allowed } = await requireRole('/pastoral', [RoleName.PASTORAL]);
  if (!allowed) return <Forbidden />;
  const items = await inbox(user);
  return (
    <div className="space-y-4">
      <PageTitle subtitle="Peticiones asignadas a vos. El contacto del solicitante sólo aparece si lo pidió.">Bandeja pastoral</PageTitle>
      <PastoralInbox items={plain(items) as Parameters<typeof PastoralInbox>[0]['items']} />
    </div>
  );
}
