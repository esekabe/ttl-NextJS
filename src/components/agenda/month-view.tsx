'use client';

import Link from 'next/link';
import { useMemo } from 'react';

import { dayNumber, longDayTitle, monthGrid, sameMonth, todayCordoba } from '@/lib/calendar';

import { DayCell, useDayDialog } from './day-dialog';
import { describe, KIND_STYLES, type CalEvent } from './shared';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MAX_CHIPS = 3;

// Vista mensual con el calendario de la maqueta v7. Tocar cualquier parte del día (número, "N más" o el espacio libre) abre el panel del día;
// tocar una actividad abre su detalle.
export function MonthView({ day, events }: { day: string; events: CalEvent[] }) {
  const { openDay } = useDayDialog();
  const today = todayCordoba();
  const weeks = useMemo(() => monthGrid(day), [day]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const event of events) map.set(event.day, [...(map.get(event.day) ?? []), event]);
    return map;
  }, [events]);

  return (
    <div className="ttl-cal-scroll">
      <div className="ttl-cal-grid" role="grid" aria-label="Calendario del mes">
        {WEEKDAYS.map((label) => (
          <div key={label} className="ttl-cal-head" role="columnheader">
            {label}
          </div>
        ))}
        {weeks.flat().map((cell) => {
          const list = byDay.get(cell) ?? [];
          const extra = list.length - MAX_CHIPS;
          const classes = ['ttl-cal-day', sameMonth(cell, day) ? '' : 'outside', cell === today ? 'today' : ''].filter(Boolean).join(' ');
          return (
            <DayCell key={cell} day={cell} className={classes}>
              <button
                type="button"
                className="ttl-day-num"
                onClick={() => openDay(cell)}
                aria-label={`${longDayTitle(cell)}: ${list.length ? `${list.length} actividad${list.length > 1 ? 'es' : ''}` : 'sin actividades'}. Ver el día`}>
                <b className={cell === today ? 'grid size-6 place-items-center rounded-full bg-[#111] text-white' : undefined}>{dayNumber(cell)}</b>
                {list.length ? <span className="text-[11px]">{list.length}</span> : null}
              </button>
              {list.slice(0, MAX_CHIPS).map((event) => (
                <EventChip key={event.id} event={event} />
              ))}
              {extra > 0 ? (
                <button type="button" className="ttl-day-num text-[11px]" onClick={() => openDay(cell)}>
                  <span>{extra} más</span>
                </button>
              ) : null}
            </DayCell>
          );
        })}
      </div>
    </div>
  );
}

export function EventChip({ event }: { event: CalEvent }) {
  const full = event.remaining === 0 && !event.registered;
  return (
    <Link href={`/agenda/${event.id}`} title={describe(event)} aria-label={describe(event)} className={`ttl-cal-event ${KIND_STYLES[event.kind].chip} ${full ? 'opacity-60' : ''}`}>
      <span>
        {event.registered ? '✓ ' : ''}
        {event.time}
      </span>{' '}
      {event.title}
      {full ? ' · completo' : ''}
    </Link>
  );
}
