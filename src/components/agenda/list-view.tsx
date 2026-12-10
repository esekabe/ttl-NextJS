import Link from 'next/link';

import { dayNumber, longDayTitle, monthShort, todayCordoba } from '@/lib/calendar';
import { EVENT_KIND_LABELS } from '@/lib/types';

import { editHref, seatsLabel, type CalEvent } from './shared';

// Vista de lista: filas con fecha, horario, lugar y cupos, como "Próximos encuentros" de la maqueta.
export function ListView({ events, returnTo }: { events: CalEvent[]; returnTo: string }) {
  const today = todayCordoba();
  if (events.length === 0) {
    return <p className="pt-empty">No hay actividades en este período. Probá con el mes siguiente o mostrá otros tipos.</p>;
  }
  return (
    <div>
      {events.map((event) => {
        const full = event.remaining === 0 && !event.registered;
        return (
          <div key={event.id} className={`pt-row ${event.day < today ? 'opacity-60' : ''}`}>
            <div className="pt-date" aria-label={longDayTitle(event.day)}>
              {dayNumber(event.day)}
              <small>{monthShort(event.day)}</small>
            </div>
            <div className="pt-grow">
              <strong>
                {event.registered ? '✓ ' : ''}
                {event.title}
              </strong>
              <span className="pt-muted first-letter:uppercase">
                {longDayTitle(event.day).split(' ')[0]} · {event.time} hs · {event.place} · {EVENT_KIND_LABELS[event.kind]}
              </span>
            </div>
            <span className={`pt-status ${full ? 'pending' : ''}`}>{seatsLabel(event)}</span>
            <div className="pt-actions">
              <Link className="pt-btn alt sm" href={`/agenda/${event.id}`}>
                Ver
              </Link>
              {event.canEdit ? (
                <Link className="pt-btn pale sm" href={editHref(event.id, returnTo)} aria-label={`Editar ${event.title}`}>
                  Editar
                </Link>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
