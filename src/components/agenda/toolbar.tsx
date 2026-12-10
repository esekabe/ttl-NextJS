import Link from 'next/link';

import { monthTitle, shift, todayCordoba, weekTitle, type View } from '@/lib/calendar';
import type { EventKind } from '@/lib/types';

import { agendaHref, ALL_KINDS, createHref, KIND_STYLES, toggleKind } from './shared';

const VIEWS: { value: View; label: string }[] = [
  { value: 'mes', label: 'Mes' },
  { value: 'semana', label: 'Semana' },
  { value: 'lista', label: 'Lista' },
];

// Barra del calendario de la maqueta v7: ‹ Hoy › · período · vista; debajo, filtros por tipo y referencias.
export function Toolbar({ view, day, kinds, canCreate }: { view: View; day: string; kinds: EventKind[]; canCreate: boolean }) {
  const state = { view, day, kinds };
  const raw = view === 'semana' ? weekTitle(day) : monthTitle(day);
  const title = raw.charAt(0).toUpperCase() + raw.slice(1);
  const unit = view === 'semana' ? 'Semana' : 'Mes';

  return (
    <>
      <div className="ttl-cal-toolbar">
        <div className="ttl-cal-nav">
          <Link className="pt-btn alt sm" href={agendaHref(state, { day: shift(view, day, -1) })} aria-label={`${unit} anterior`}>
            ‹
          </Link>
          <Link className="pt-btn alt sm" href={agendaHref(state, { day: todayCordoba() })}>
            Hoy
          </Link>
          <Link className="pt-btn alt sm" href={agendaHref(state, { day: shift(view, day, 1) })} aria-label={`${unit} siguiente`}>
            ›
          </Link>
          <h2>{title}</h2>
        </div>
        <div className="ttl-cal-nav">
          <nav aria-label="Vista" className="flex rounded-[9px] border border-[#dcdcdc] bg-white p-0.5">
            {VIEWS.map((option) => (
              <Link
                key={option.value}
                href={agendaHref(state, { view: option.value })}
                aria-current={view === option.value ? 'page' : undefined}
                className={`rounded-[7px] px-3 py-1.5 text-[13px] font-bold ${view === option.value ? 'bg-[#111] text-white' : 'text-[#555] hover:bg-[#f1f1f1]'}`}>
                {option.label}
              </Link>
            ))}
          </nav>
          {canCreate ? (
            <Link className="pt-btn sm" href={createHref(day, agendaHref(state))}>
              + Crear actividad
            </Link>
          ) : null}
        </div>
      </div>
      <div className="ttl-cal-options">
        <span className="font-bold">Mostrar:</span>
        {ALL_KINDS.map((kind) => {
          const on = kinds.includes(kind);
          return (
            <Link
              key={kind}
              href={agendaHref(state, { kinds: toggleKind(kinds, kind) })}
              role="checkbox"
              aria-checked={on}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 font-semibold ${
                on ? 'border-[#cfcfcf] bg-white text-[#222]' : 'border-dashed border-[#bdbdbd] text-[#8a8a8a]'
              }`}>
              <span className={`size-2.5 rounded-[3px] ${on ? KIND_STYLES[kind].dot : 'bg-[#d5d5d5]'}`} aria-hidden="true" />
              {KIND_STYLES[kind].label}
            </Link>
          );
        })}
        <span className="ttl-cal-legend">
          <span className="font-bold text-[#222]">✓</span> Estás inscripto
        </span>
      </div>
    </>
  );
}
