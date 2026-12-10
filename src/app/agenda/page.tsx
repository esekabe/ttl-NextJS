import type { Metadata } from 'next';

import { DayDialogProvider } from '@/components/agenda/day-dialog';
import { MonthView } from '@/components/agenda/month-view';
import { agendaHref, ALL_KINDS, type CalEvent } from '@/components/agenda/shared';
import { PageTitle } from '@/components/ui';
import { ListView } from '@/components/agenda/list-view';
import { Toolbar } from '@/components/agenda/toolbar';
import { WeekView } from '@/components/agenda/week-view';
import { isoDay } from '@/lib/dates';
import { isValidDay, rangeFor, todayCordoba, type View } from '@/lib/calendar';
import type { EventKind } from '@/lib/types';
import { hasRole } from '@/server/auth';
import { RoleName } from '@/server/enums';
import { listEventsBetween, myRegistrations } from '@/server/events';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Agenda' };

type Search = { vista?: string; fecha?: string; tipos?: string; tipo?: string };

function parseKinds(search: Search): EventKind[] {
  // `tipo` es el filtro único de la versión anterior; se sigue aceptando en enlaces viejos.
  const raw = search.tipos ?? search.tipo;
  if (!raw) return ALL_KINDS;
  if (raw === 'ninguno') return [];
  const asked = raw.split(',');
  return ALL_KINDS.filter((kind) => asked.includes(kind));
}

// Agenda con estética de calendario (vistas Mes, Semana y Lista). El estado vive en la URL:
// /agenda?vista=semana&fecha=2026-12-08&tipos=REUNION,EVENTO
export default async function AgendaPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const view: View = search.vista === 'semana' || search.vista === 'lista' ? search.vista : 'mes';
  const today = todayCordoba();
  const day = isValidDay(search.fecha) ? search.fecha : today;
  const kinds = parseKinds(search);

  const user = await requireUser('/agenda');
  const { from, to } = rangeFor(view, day);
  const [rows, mine] = await Promise.all([
    kinds.length ? listEventsBetween({ from, to, kinds }) : Promise.resolve([]),
    myRegistrations(user.id),
  ]);
  const registered = new Set(mine.map((event) => event.id));
  // Crear: editores y administradores. Editar: además, el líder en las actividades que organiza (la API lo vuelve a verificar).
  const canCreate = hasRole(user, RoleName.EDITOR, RoleName.ADMIN);
  const isLeader = hasRole(user, RoleName.LIDER);
  const events: CalEvent[] = rows.map((event) => ({
    id: event.id,
    title: event.title,
    kind: event.kind as EventKind,
    day: isoDay(event.date),
    time: event.time,
    place: event.place,
    capacity: event.capacity,
    remaining: event.remaining,
    registered: registered.has(event.id),
    canEdit: canCreate || (isLeader && event.organizerId === user.id),
  }));


  const returnTo = agendaHref({ view, day, kinds });

  return (
    <>
      <PageTitle overline="Mi TTL / Agenda" subtitle="Encuentros y actividades de la casa. Tocá un día para ver sus actividades.">
        Calendario
      </PageTitle>
      <section className="pt-card ttl-calendar">
        <Toolbar view={view} day={day} kinds={kinds} canCreate={canCreate} />
        <DayDialogProvider events={events} canCreate={canCreate} view={view} kinds={kinds}>
          {view === 'mes' ? <MonthView day={day} events={events} /> : null}
          {view === 'semana' ? <WeekView day={day} events={events} canCreate={canCreate} returnTo={returnTo} /> : null}
          {view === 'lista' ? <ListView events={events} returnTo={returnTo} /> : null}
        </DayDialogProvider>
        <p className="pt-muted">Horarios en hora de Córdoba. Las actividades con ✓ son las tuyas.</p>
      </section>
    </>
  );
}
