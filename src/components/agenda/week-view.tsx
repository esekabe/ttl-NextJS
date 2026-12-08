import Link from 'next/link';

import { dayNumber, minutesOf, todayCordoba, weekDays, weekdayShort } from '@/lib/calendar';

import { describe, KIND_STYLES, type CalEvent } from './shared';

// Vista semanal estilo Google Calendar: columnas por día y una grilla horaria.
// Las actividades no tienen hora de fin cargada: se dibujan con una duración estimada de 90 minutos.
const FIRST_HOUR = 7;
const LAST_HOUR = 23;
const HOUR_PX = 52;
const BLOCK_MIN = 90;

type Placed = CalEvent & { top: number; lane: number; lanes: number };

// Ubica cada actividad en un carril para que las que se superponen queden lado a lado.
function place(events: CalEvent[]): Placed[] {
  const sorted = [...events].sort((a, b) => a.time.localeCompare(b.time));
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...group.map((e) => e.lane + 1));
    group.forEach((e) => (e.lanes = lanes));
    group = [];
  };
  for (const event of sorted) {
    const start = minutesOf(event.time);
    if (start >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    const taken = new Set(group.filter((e) => minutesOf(e.time) + BLOCK_MIN > start).map((e) => e.lane));
    let lane = 0;
    while (taken.has(lane)) lane += 1;
    const clamped = Math.min(Math.max(start, FIRST_HOUR * 60), LAST_HOUR * 60 - BLOCK_MIN / 2);
    const item: Placed = { ...event, top: ((clamped - FIRST_HOUR * 60) / 60) * HOUR_PX, lane, lanes: 1 };
    group.push(item);
    placed.push(item);
    groupEnd = Math.max(groupEnd, start + BLOCK_MIN);
  }
  flush();
  return placed;
}

export function WeekView({ day, events }: { day: string; events: CalEvent[] }) {
  const days = weekDays(day);
  const today = todayCordoba();
  const hours = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => FIRST_HOUR + i);
  const height = hours.length * HOUR_PX;

  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <div>
        {/* Encabezado de días */}
        <div className="grid grid-cols-[36px_repeat(7,minmax(0,1fr))] sm:grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-border">
          <div />
          {days.map((cell) => {
            const isToday = cell === today;
            return (
              <div key={cell} className="py-2 text-center">
                <p className={`text-[10px] font-medium tracking-wide sm:text-[11px] ${isToday ? 'text-primary' : 'text-muted'}`}>{weekdayShort(cell)}</p>
                <p
                  className={`mx-auto mt-0.5 grid size-8 place-items-center rounded-full text-base sm:size-10 sm:text-xl ${
                    isToday ? 'bg-primary text-white' : 'text-text'
                  }`}>
                  {dayNumber(cell)}
                </p>
              </div>
            );
          })}
        </div>

        {/* Grilla horaria */}
        <div className="grid grid-cols-[36px_repeat(7,minmax(0,1fr))] sm:grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div className="relative" style={{ height }}>
            {hours.map((hour, i) => (
              <span key={hour} className="absolute right-1 -translate-y-1/2 text-[10px] text-muted sm:right-2" style={{ top: i * HOUR_PX }}>
                {i === 0 ? '' : <><span className="sm:hidden">{hour}</span><span className="hidden sm:inline">{`${String(hour).padStart(2, '0')}:00`}</span></>}
              </span>
            ))}
          </div>
          {days.map((cell) => {
            const placed = place(events.filter((event) => event.day === cell));
            return (
              <div key={cell} className={`relative border-l border-border ${cell === today ? 'bg-primary-light/30' : ''}`} style={{ height }}>
                {hours.map((hour, i) => (
                  <div key={hour} className="absolute inset-x-0 border-t border-border/70" style={{ top: i * HOUR_PX }} aria-hidden="true" />
                ))}
                {placed.map((event) => {
                  const style = KIND_STYLES[event.kind];
                  const width = 100 / event.lanes;
                  return (
                    <Link
                      key={event.id}
                      href={`/agenda/${event.id}`}
                      title={describe(event)}
                      aria-label={describe(event)}
                      className={`absolute overflow-hidden rounded-md border-l-2 px-0.5 py-0.5 text-[10px] leading-tight sm:border-l-4 sm:px-1.5 sm:py-1 sm:text-xs shadow-sm ring-1 ring-surface transition hover:z-10 hover:shadow-md ${
                        event.registered ? `${style.solid} border-black/20` : `${style.soft} ${style.bar}`
                      } ${event.remaining === 0 && !event.registered ? 'opacity-60' : ''}`}
                      style={{
                        top: event.top + 1,
                        height: (BLOCK_MIN / 60) * HOUR_PX - 3,
                        left: `calc(${event.lane * width}% + 2px)`,
                        width: `calc(${width}% - 3px)`,
                      }}>
                      <p lang="es" className="line-clamp-3 hyphens-auto break-words font-semibold sm:line-clamp-none sm:truncate">
                        {event.registered ? '✓ ' : ''}
                        {event.title}
                      </p>
                      <p className="hidden truncate opacity-90 sm:block">{event.time} hs</p>
                      <p className="hidden truncate opacity-80 sm:block">{event.place}</p>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
