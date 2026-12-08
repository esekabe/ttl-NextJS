import Link from 'next/link';

import { Icon } from '@/components/icons';
import { dayNumber, monthGrid, monthTitle, sameMonth, todayCordoba, WEEKDAYS_MINI, type View } from '@/lib/calendar';
import type { EventKind } from '@/lib/types';

import { agendaHref, ALL_KINDS, KIND_STYLES, toggleKind } from './shared';

// Barra lateral (pantallas grandes): botón Crear para editores, mini calendario y filtros por tipo.
export function Sidebar({
  view,
  day,
  kinds,
  daysWithEvents,
  canCreate,
}: {
  view: View;
  day: string;
  kinds: EventKind[];
  daysWithEvents: Set<string>;
  canCreate: boolean;
}) {
  const state = { view, day, kinds };
  const today = todayCordoba();
  const weeks = monthGrid(day);

  return (
    <aside className="hidden w-60 shrink-0 space-y-6 lg:block">
      {canCreate ? (
        <Link
          href="/admin/agenda/nueva"
          className="inline-flex items-center gap-3 rounded-2xl bg-surface py-3 pl-4 pr-6 font-semibold text-text shadow-md ring-1 ring-border hover:shadow-lg">
          <Icon name="plus" width={24} height={24} className="text-accent" /> Crear
        </Link>
      ) : null}

      <div>
        <p className="mb-2 px-1 text-sm font-semibold text-text first-letter:uppercase">{monthTitle(day)}</p>
        <table className="w-full table-fixed text-center text-xs">
          <thead>
            <tr>
              {WEEKDAYS_MINI.map((label, i) => (
                <th key={i} scope="col" className="pb-1 font-medium text-muted">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]}>
                {week.map((cell) => {
                  const isToday = cell === today;
                  const isSelected = cell === day;
                  return (
                    <td key={cell} className="p-0.5">
                      <Link
                        href={agendaHref(state, { day: cell })}
                        aria-label={cell}
                        className={`relative mx-auto grid size-7 place-items-center rounded-full ${
                          isToday
                            ? 'bg-primary font-semibold text-white'
                            : isSelected
                              ? 'bg-primary-light font-semibold text-primary'
                              : sameMonth(cell, day)
                                ? 'text-text hover:bg-primary-light'
                                : 'text-muted/60 hover:bg-primary-light'
                        }`}>
                        {dayNumber(cell)}
                        {daysWithEvents.has(cell) && !isToday ? (
                          <span className="absolute bottom-0.5 size-1 rounded-full bg-accent" aria-hidden="true" />
                        ) : null}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <p className="mb-2 px-1 text-sm font-semibold text-text">Tipos de actividad</p>
        <ul className="space-y-0.5">
          {ALL_KINDS.map((kind) => {
            const on = kinds.includes(kind);
            return (
              <li key={kind}>
                <Link
                  href={agendaHref(state, { kinds: toggleKind(kinds, kind) })}
                  role="checkbox"
                  aria-checked={on}
                  className="flex items-center gap-3 rounded-lg px-1 py-1.5 text-sm text-text hover:bg-primary-light">
                  <span
                    className={`grid size-4.5 place-items-center rounded-[4px] border-2 ${KIND_STYLES[kind].border} ${on ? KIND_STYLES[kind].dot : 'bg-surface'}`}
                    aria-hidden="true">
                    {on ? <Icon name="check" width={12} height={12} strokeWidth={3} className="text-white" /> : null}
                  </span>
                  {KIND_STYLES[kind].label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-1.5 px-1 text-xs text-muted">
        <p className="flex items-center gap-2">
          <span className="inline-block h-3 w-6 rounded bg-[#3B6FB6]" aria-hidden="true" /> Inscripto
        </p>
        <p className="flex items-center gap-2">
          <span className="inline-flex w-6 justify-center" aria-hidden="true">
            <span className="size-2 rounded-full bg-[#3B6FB6]" />
          </span>
          Sin inscripción
        </p>
        <p>Horarios en hora de Córdoba.</p>
      </div>
    </aside>
  );
}

// Filtros por tipo en el teléfono (la barra lateral se oculta).
export function MobileKindFilters({ view, day, kinds }: { view: View; day: string; kinds: EventKind[] }) {
  const state = { view, day, kinds };
  return (
    <nav aria-label="Tipos de actividad" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
      {ALL_KINDS.map((kind) => {
        const on = kinds.includes(kind);
        return (
          <Link
            key={kind}
            href={agendaHref(state, { kinds: toggleKind(kinds, kind) })}
            role="checkbox"
            aria-checked={on}
            className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm ${
              on ? 'border-border bg-surface text-text' : 'border-dashed border-border text-muted'
            }`}>
            <span className={`size-2.5 rounded-full ${on ? KIND_STYLES[kind].dot : 'bg-border'}`} aria-hidden="true" />
            {KIND_STYLES[kind].label}
          </Link>
        );
      })}
    </nav>
  );
}
