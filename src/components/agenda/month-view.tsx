'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Icon } from '@/components/icons';
import { EVENT_KIND_LABELS } from '@/lib/types';
import { dayNumber, longDayTitle, monthGrid, sameMonth, todayCordoba, WEEKDAYS_SHORT } from '@/lib/calendar';

import { describe, KIND_STYLES, seatsLabel, type CalEvent } from './shared';

const MAX_CHIPS = 3;

// Vista mensual estilo Google Calendar. En pantallas grandes cada día muestra sus actividades;
// en el teléfono, puntos de color. Al elegir un día, debajo se listan sus actividades con cupos.
export function MonthView({ day, events, initialSelected }: { day: string; events: CalEvent[]; initialSelected: string }) {
  const [selected, setSelected] = useState(initialSelected);
  const today = todayCordoba();
  const weeks = useMemo(() => monthGrid(day), [day]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const event of events) map.set(event.day, [...(map.get(event.day) ?? []), event]);
    return map;
  }, [events]);
  const selectedEvents = byDay.get(selected) ?? [];

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS_SHORT.map((label) => (
            <div key={label} className="py-2 text-center text-[11px] font-medium tracking-wide text-muted">
              {label}
            </div>
          ))}
        </div>
        <div role="grid" aria-label="Calendario del mes">
          {weeks.map((week) => (
            <div key={week[0]} role="row" className="grid grid-cols-7 border-b border-border last:border-b-0">
              {week.map((cell) => {
                const list = byDay.get(cell) ?? [];
                const inMonth = sameMonth(cell, day);
                const isToday = cell === today;
                const isSelected = cell === selected;
                const extra = list.length - MAX_CHIPS;
                return (
                  <div
                    key={cell}
                    role="gridcell"
                    aria-selected={isSelected}
                    onClick={() => setSelected(cell)}
                    className={`min-h-16 cursor-pointer border-r border-border p-1 last:border-r-0 md:min-h-28 ${
                      isSelected ? 'bg-primary-light/60' : inMonth ? 'hover:bg-background' : 'bg-background/60'
                    }`}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(cell);
                      }}
                      aria-label={`${longDayTitle(cell)}${list.length ? `, ${list.length} actividad${list.length > 1 ? 'es' : ''}` : ''}`}
                      className={`mx-auto mb-1 grid size-7 place-items-center rounded-full text-xs font-medium ${
                        isToday ? 'bg-primary text-white' : inMonth ? 'text-text hover:bg-primary-light' : 'text-muted/60'
                      }`}>
                      {dayNumber(cell)}
                    </button>

                    {/* Teléfono: puntos de color */}
                    <div className="flex flex-wrap justify-center gap-0.5 md:hidden" aria-hidden="true">
                      {list.slice(0, 4).map((event) => (
                        <span key={event.id} className={`size-1.5 rounded-full ${KIND_STYLES[event.kind].dot}`} />
                      ))}
                    </div>

                    {/* Pantallas grandes: actividades del día */}
                    <ul className="hidden space-y-0.5 md:block">
                      {list.slice(0, MAX_CHIPS).map((event) => (
                        <li key={event.id}>
                          <EventChip event={event} />
                        </li>
                      ))}
                      {extra > 0 ? (
                        <li>
                          <button type="button" className="w-full rounded px-1.5 text-left text-xs font-medium text-muted hover:bg-primary-light">
                            {extra} más
                          </button>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <section aria-live="polite" className="space-y-2">
        <h2 className="text-base font-semibold text-text first-letter:uppercase">
          {selected === today ? 'Hoy · ' : ''}
          {longDayTitle(selected)}
        </h2>
        {selectedEvents.length === 0 ? (
          <p className="text-sm text-muted">No hay actividades este día.</p>
        ) : (
          <ul className="space-y-2">
            {selectedEvents.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// Chip dentro de la grilla: sólido si estás inscripto, con punto de color si no (como los eventos sin confirmar de Google).
function EventChip({ event }: { event: CalEvent }) {
  const style = KIND_STYLES[event.kind];
  return (
    <Link
      href={`/agenda/${event.id}`}
      title={describe(event)}
      aria-label={describe(event)}
      onClick={(e) => e.stopPropagation()}
      className={`flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-xs ${
        event.registered ? `${style.solid} font-medium` : 'text-text hover:bg-primary-light'
      } ${event.remaining === 0 && !event.registered ? 'opacity-60' : ''}`}>
      {event.registered ? (
        <Icon name="check" width={11} height={11} strokeWidth={3} className="shrink-0" />
      ) : (
        <span className={`size-2 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
      )}
      <span className="shrink-0">{event.time}</span>
      <span className="truncate font-medium">{event.title}</span>
    </Link>
  );
}

export function EventCard({ event }: { event: CalEvent }) {
  const style = KIND_STYLES[event.kind];
  const full = event.remaining === 0 && !event.registered;
  return (
    <Link
      href={`/agenda/${event.id}`}
      className={`flex gap-3 rounded-card border border-border border-l-4 ${style.bar} bg-surface p-3 transition hover:shadow-sm`}>
      <div className="w-12 shrink-0 text-sm font-semibold text-text">{event.time}</div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="line-clamp-2 font-semibold text-text">{event.title}</p>
        <p className="truncate text-sm text-muted">{event.place}</p>
        <p className={`text-xs font-semibold ${event.registered ? 'text-success' : full ? 'text-danger' : style.text}`}>{seatsLabel(event)}</p>
      </div>
      <span className={`hidden h-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline ${style.soft}`}>{EVENT_KIND_LABELS[event.kind]}</span>
    </Link>
  );
}
