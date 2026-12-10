'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Icon } from '@/components/icons';
import { longDayTitle, todayCordoba, type View } from '@/lib/calendar';
import { EVENT_KIND_LABELS, type EventKind } from '@/lib/types';

import { agendaHref, createHref, editHref, KIND_STYLES, seatsLabel, type CalEvent } from './shared';

// Panel con las actividades de un día. Se abre al tocar un día en las vistas Mes y Semana:
// lista las actividades (con cupos e inscripción) y, según el rol, permite crear una en esa fecha o editar las existentes.

type DayDialogApi = { openDay: (day: string) => void };

const DayDialogContext = createContext<DayDialogApi>({ openDay: () => undefined });

export function useDayDialog(): DayDialogApi {
  return useContext(DayDialogContext);
}

export function DayDialogProvider({
  events,
  canCreate,
  view,
  kinds,
  children,
}: {
  events: CalEvent[];
  canCreate: boolean;
  view: View;
  kinds: EventKind[];
  children: ReactNode;
}) {
  const [day, setDay] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const openDay = useCallback((value: string) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setDay(value);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (day && dialog && !dialog.open) dialog.showModal();
  }, [day]);

  const close = () => {
    dialogRef.current?.close();
  };

  const api = useMemo(() => ({ openDay }), [openDay]);
  const list = day ? events.filter((event) => event.day === day) : [];
  // Al guardar en el panel de administración se vuelve a esta misma vista, en el día elegido.
  const returnTo = day ? agendaHref({ view, day, kinds }) : '/agenda';
  const isToday = day === todayCordoba();

  return (
    <DayDialogContext.Provider value={api}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="day-dialog-title"
        onClose={() => {
          setDay(null);
          openerRef.current?.focus?.();
        }}
        onClick={(event) => {
          // Clic en el fondo oscuro: cierra.
          if (event.target === event.currentTarget) close();
        }}
        className="pt-dialog pt-side-dialog">
        {day ? (
          <div className="flex min-h-full flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="pt-overline text-muted">{isToday ? 'Hoy · ' : ''}Agenda de la casa</div>
                <h2 id="day-dialog-title" tabIndex={-1} autoFocus className="outline-none first-letter:uppercase">
                  {longDayTitle(day)}
                </h2>
                <p className="pt-muted">{list.length === 0 ? 'Sin actividades' : `${list.length} actividad${list.length > 1 ? 'es' : ''}`}</p>
              </div>
              <button type="button" onClick={close} aria-label="Cerrar" className="pt-btn alt sm">
                <Icon name="close" width={16} height={16} />
              </button>
            </div>

            <div className="mt-4 flex-1">
              {list.length === 0 ? (
                <p className="pt-empty">No hay actividades programadas este día.</p>
              ) : (
                list.map((event) => <DayItem key={event.id} event={event} returnTo={returnTo} onNavigate={close} />)
              )}
            </div>

            <div className="pt-actions mt-5 border-t border-[#efefef] pt-4">
              {canCreate ? (
                <Link href={createHref(day, returnTo)} onClick={close} className="pt-btn">
                  + Crear actividad este día
                </Link>
              ) : null}
              <button type="button" className="pt-btn alt" onClick={close}>
                Cerrar
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </DayDialogContext.Provider>
  );
}

function DayItem({ event, returnTo, onNavigate }: { event: CalEvent; returnTo: string; onNavigate: () => void }) {
  const full = event.remaining === 0 && !event.registered;
  return (
    <div className="pt-row">
      <span className={`mt-1 size-3 shrink-0 self-start rounded-[3px] ${KIND_STYLES[event.kind].dot}`} aria-hidden="true" />
      <Link href={`/agenda/${event.id}`} onClick={onNavigate} className="pt-grow hover:underline">
        <strong>
          {event.registered ? '✓ ' : ''}
          {event.title}
        </strong>
        <span className="pt-muted">
          {event.time} hs · {EVENT_KIND_LABELS[event.kind]} · {event.place}
        </span>
        <span className={`pt-muted font-bold ${full ? 'text-danger' : 'text-[#252525]'}`}>{seatsLabel(event)}</span>
      </Link>
      {event.canEdit ? (
        <Link href={editHref(event.id, returnTo)} onClick={onNavigate} aria-label={`Editar ${event.title}`} className="pt-btn alt sm">
          <Icon name="edit" width={14} height={14} /> Editar
        </Link>
      ) : null}
    </div>
  );
}

// Encabezado de día clickeable en la vista Semana.
export function WeekDayButton({ day, children, label }: { day: string; children: ReactNode; label: string }) {
  const { openDay } = useDayDialog();
  return (
    <button type="button" onClick={() => openDay(day)} aria-label={label} className="w-full rounded-[5px] font-semibold hover:bg-[#dedede]">
      {children}
    </button>
  );
}

// Celda de un día (vista Mes) o de una franja (vista Semana): un clic en cualquier parte libre del recuadro
// abre el mismo panel del día que el número. Los clics en una actividad o en "+" siguen haciendo lo suyo.
// Para teclado y lectores de pantalla, el número del día (o el encabezado en Semana) sigue siendo el botón.
export function DayCell({ day, className, children }: { day: string; className?: string; children: ReactNode }) {
  const { openDay } = useDayDialog();
  return (
    <div
      role="gridcell"
      className={`${className ?? ''} ttl-day-click`}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a, button')) return;
        openDay(day);
      }}>
      {children}
    </div>
  );
}
