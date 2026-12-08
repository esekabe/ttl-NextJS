import { dayNumber, longDayTitle, monthShort, todayCordoba, weekdayShort } from '@/lib/calendar';

import { EventCard } from './month-view';
import type { CalEvent } from './shared';

// Vista de lista (la "Agenda" de Google Calendar): días con actividades del mes, con cupos e inscripción.
export function ListView({ events }: { events: CalEvent[] }) {
  const today = todayCordoba();
  const days = [...new Set(events.map((event) => event.day))];

  if (days.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-border bg-surface p-8 text-center">
        <p className="font-semibold text-text">No hay actividades en este período</p>
        <p className="text-sm text-muted">Probá con el mes siguiente o activá otros tipos de actividad.</p>
      </div>
    );
  }

  return (
    <ol className="divide-y divide-border rounded-card border border-border bg-surface">
      {days.map((day) => {
        const isToday = day === today;
        return (
          <li key={day} className={`flex gap-3 p-3 sm:gap-5 sm:p-4 ${day < today ? 'opacity-60' : ''}`}>
            <div className="w-14 shrink-0 text-center" aria-label={longDayTitle(day)}>
              <p className={`text-[11px] font-medium tracking-wide ${isToday ? 'text-primary' : 'text-muted'}`}>{weekdayShort(day)}</p>
              <p className={`mx-auto grid size-10 place-items-center rounded-full text-xl ${isToday ? 'bg-primary text-white' : 'text-text'}`}>
                {dayNumber(day)}
              </p>
              <p className="text-[11px] uppercase text-muted">{monthShort(day)}</p>
            </div>
            <ul className="min-w-0 flex-1 space-y-2">
              {events
                .filter((event) => event.day === day)
                .map((event) => (
                  <li key={event.id}>
                    <EventCard event={event} />
                  </li>
                ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
