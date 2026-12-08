import type { Metadata } from 'next';
import Link from 'next/link';

import { MonthView } from '@/components/agenda/month-view';
import { ALL_KINDS, type CalEvent } from '@/components/agenda/shared';
import { ListView } from '@/components/agenda/list-view';
import { MobileKindFilters, Sidebar } from '@/components/agenda/sidebar';
import { Toolbar } from '@/components/agenda/toolbar';
import { WeekView } from '@/components/agenda/week-view';
import { Icon } from '@/components/icons';
import { isoDay } from '@/lib/dates';
import { isValidDay, rangeFor, sameMonth, todayCordoba, type View } from '@/lib/calendar';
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
  }));

  // Día elegido al abrir el mes: la fecha pedida, hoy, o el primer día con actividades del mes.
  const firstInMonth = events.find((event) => sameMonth(event.day, day))?.day;
  const initialSelected = search.fecha && isValidDay(search.fecha) ? day : sameMonth(today, day) ? today : (firstInMonth ?? `${day.slice(0, 7)}-01`);
  const canCreate = hasRole(user, RoleName.EDITOR, RoleName.ADMIN);

  return (
    <div className="flex gap-6">
      <Sidebar view={view} day={day} kinds={kinds} daysWithEvents={new Set(events.map((event) => event.day))} canCreate={canCreate} />
      <div className="min-w-0 flex-1 space-y-4">
        <Toolbar view={view} day={day} kinds={kinds} />
        <MobileKindFilters view={view} day={day} kinds={kinds} />
        {view === 'mes' ? <MonthView key={`${day}-${kinds.join()}`} day={day} events={events} initialSelected={initialSelected} /> : null}
        {view === 'semana' ? <WeekView day={day} events={events} /> : null}
        {view === 'lista' ? <ListView events={events} /> : null}
        <p className="text-xs text-muted lg:hidden">Horarios en hora de Córdoba. Las actividades con ✓ son las tuyas.</p>
        {canCreate ? (
          <Link
            href="/admin/agenda/nueva"
            aria-label="Crear actividad"
            className="fixed bottom-20 right-4 z-20 grid size-14 place-items-center rounded-2xl bg-surface text-accent shadow-lg ring-1 ring-border lg:hidden">
            <Icon name="plus" width={28} height={28} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
