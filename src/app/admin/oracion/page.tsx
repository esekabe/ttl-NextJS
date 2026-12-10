import type { Metadata } from 'next';

import { PrayerAssignments, PrayerSlotForm } from '@/components/admin/misc';
import { Card, ChipLink, Forbidden, Muted, PageTitle, SectionTitle } from '@/components/ui';
import { PRAYER_STATUS_LABELS, type PrayerStatus } from '@/lib/types';
import { listPrayerRequests, listUsers } from '@/server/admin';
import { PrayerStatus as Statuses, RoleName } from '@/server/enums';
import { plain } from '@/server/plain';
import { listSlots } from '@/server/prayer';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Oración' };

// Sólo administradores. El texto de las peticiones nunca llega a esta pantalla: el servicio no lo devuelve.
export default async function OracionAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { allowed } = await requireRole('/admin/oracion', [RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const { estado } = await searchParams;
  const status = estado && estado in Statuses ? (estado as PrayerStatus) : undefined;
  const [requests, pastorals, slots] = await Promise.all([
    listPrayerRequests({ status, limit: 100 }),
    listUsers({ role: RoleName.PASTORAL, limit: 100 }),
    listSlots(),
  ]);

  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión" subtitle="Las peticiones se muestran sin su texto. Sólo el equipo pastoral asignado puede leerlas.">Peticiones de oración</PageTitle>
      <SectionTitle>Peticiones</SectionTitle>
      <nav aria-label="Filtrar por estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <ChipLink href="/admin/oracion" selected={!status}>
          Todas
        </ChipLink>
        {(Object.keys(PRAYER_STATUS_LABELS) as PrayerStatus[]).map((value) => (
          <ChipLink key={value} href={`/admin/oracion?estado=${value}`} selected={status === value}>
            {PRAYER_STATUS_LABELS[value]}
          </ChipLink>
        ))}
      </nav>
      <PrayerAssignments
        requests={plain(requests) as Parameters<typeof PrayerAssignments>[0]['requests']}
        pastorals={pastorals.map((p) => ({ id: p.id, name: p.name }))}
      />
      <SectionTitle>Horarios de oración</SectionTitle>
      <Card>
        {slots.length === 0 ? <Muted>No hay horarios publicados.</Muted> : null}
        <ul className="space-y-1 text-sm">
          {slots.map((slot) => (
            <li key={slot.id}>
              <span className="font-semibold">{slot.title}</span> · {slot.day} · {slot.time} hs ({slot.place})
            </li>
          ))}
        </ul>
      </Card>
      <PrayerSlotForm />
    </div>
  );
}
