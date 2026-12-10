import type { Metadata } from 'next';

import { ButtonLink, Card, EmptyState, Forbidden, Muted, PageTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { EVENT_KIND_LABELS, type EventKind } from '@/lib/types';
import { hasRole } from '@/server/auth';
import { RoleName } from '@/server/enums';
import { listEvents, organizedBy } from '@/server/events';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Agenda' };

export default async function AgendaAdmin() {
  const { user, allowed } = await requireRole('/admin/agenda', [RoleName.EDITOR, RoleName.ADMIN, RoleName.LIDER]);
  if (!allowed) return <Forbidden />;
  const isEditor = hasRole(user, RoleName.EDITOR, RoleName.ADMIN);
  // Editores y administradores ven toda la agenda (incluidas las pasadas); un líder, sólo lo que organiza.
  const events = isEditor ? await listEvents({ from: '2000-01-01', limit: 100 }) : await organizedBy(user.id);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión" subtitle={isEditor ? undefined : 'Actividades que organizás.'}>Gestión de actividades</PageTitle>
      {isEditor ? <ButtonLink href="/admin/agenda/nueva">Nueva actividad</ButtonLink> : null}
      {events.length === 0 ? (
        <EmptyState title={isEditor ? 'No hay actividades cargadas' : 'No tenés actividades asignadas'} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {events.map((event) => {
            const past = event.date.toISOString().slice(0, 10) < today;
            return (
              <li key={event.id}>
                <Card href={`/admin/agenda/${event.id}`} label={`Editar ${event.title}`} className={past ? 'opacity-60' : undefined}>
                  <p className="font-semibold">{event.title}</p>
                  <Muted>
                    {EVENT_KIND_LABELS[event.kind as EventKind]} · {formatDate(event.date)} · {event.time} hs{past ? ' · pasada' : ''}
                  </Muted>
                  <Muted>
                    Inscriptos: {event.registeredCount} de {event.capacity}
                  </Muted>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
