import Link from 'next/link';

import { dayNumber, longDayTitle, todayCordoba, weekDays } from '@/lib/calendar';

import { DayCell, WeekDayButton } from './day-dialog';
import { EventChip } from './month-view';
import { createHref, type CalEvent } from './shared';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const HOURS = Array.from({ length: 17 }, (_, i) => 7 + i); // 07:00 a 23:00

// Vista semanal de la maqueta v7: una fila por hora y las actividades en la franja en que empiezan.
// Quien puede crear ve "+" en cada franja para cargar una actividad en ese día y hora.
export function WeekView({ day, events, canCreate, returnTo }: { day: string; events: CalEvent[]; canCreate: boolean; returnTo: string }) {
  const days = weekDays(day);
  const today = todayCordoba();
  const hourOf = (time: string) => Math.min(Math.max(Number(time.slice(0, 2)), HOURS[0]), HOURS[HOURS.length - 1]);

  return (
    <div className="ttl-cal-scroll">
      <div className="ttl-week-grid" role="grid" aria-label="Calendario de la semana">
        <div className="ttl-cal-head" />
        {days.map((cell, i) => (
          <div key={cell} className={`ttl-cal-head ${cell === today ? 'bg-[#e9e9e9]' : ''}`} role="columnheader">
            <WeekDayButton day={cell} label={`${longDayTitle(cell)}: ver las actividades del día`}>
              {WEEKDAYS[i]} {dayNumber(cell)}
            </WeekDayButton>
          </div>
        ))}
        {HOURS.map((hour) => (
          <div key={hour} className="contents" role="row">
            <div className="ttl-hour">{String(hour).padStart(2, '0')}:00</div>
            {days.map((cell) => {
              const list = events.filter((event) => event.day === cell && hourOf(event.time) === hour);
              const time = `${String(hour).padStart(2, '0')}:00`;
              return (
                <DayCell key={cell} day={cell} className={`ttl-hour-cell ${cell === today ? 'bg-[#f7f7f7]' : ''}`}>
                  {canCreate ? (
                    <Link className="ttl-hour-add" href={createHref(cell, returnTo, time)} aria-label={`Crear actividad el ${longDayTitle(cell)} a las ${time}`}>
                      +
                    </Link>
                  ) : null}
                  {list.map((event) => (
                    <EventChip key={event.id} event={event} />
                  ))}
                </DayCell>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
