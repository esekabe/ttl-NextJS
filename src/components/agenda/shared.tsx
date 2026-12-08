// Piezas compartidas por las vistas de calendario de la agenda (sin estado: sirven en servidor y cliente).
import type { View } from '@/lib/calendar';
import type { EventKind } from '@/lib/types';

export type CalEvent = {
  id: string;
  title: string;
  kind: EventKind;
  day: string; // AAAA-MM-DD
  time: string; // HH:mm, hora de Córdoba
  place: string;
  capacity: number;
  remaining: number;
  registered: boolean;
};

export const ALL_KINDS: EventKind[] = ['REUNION', 'EVENTO', 'CONFERENCIA'];

// Un color por tipo de actividad, como los calendarios de Google. Clases completas para que Tailwind las detecte.
export const KIND_STYLES: Record<EventKind, { label: string; dot: string; solid: string; soft: string; border: string; bar: string; text: string }> = {
  REUNION: {
    label: 'Reuniones',
    dot: 'bg-[#3B6FB6]',
    solid: 'bg-[#3B6FB6] text-white',
    soft: 'bg-[#3B6FB6]/12 text-[#244a80]',
    border: 'border-[#3B6FB6]',
    bar: 'border-l-[#3B6FB6]',
    text: 'text-[#3B6FB6]',
  },
  EVENTO: {
    label: 'Eventos',
    dot: 'bg-[#C98A1B]',
    solid: 'bg-[#C98A1B] text-white',
    soft: 'bg-[#C98A1B]/15 text-[#7a5200]',
    border: 'border-[#C98A1B]',
    bar: 'border-l-[#C98A1B]',
    text: 'text-[#a26d10]',
  },
  CONFERENCIA: {
    label: 'Conferencias',
    dot: 'bg-[#7B4FA0]',
    solid: 'bg-[#7B4FA0] text-white',
    soft: 'bg-[#7B4FA0]/12 text-[#58357a]',
    border: 'border-[#7B4FA0]',
    bar: 'border-l-[#7B4FA0]',
    text: 'text-[#7B4FA0]',
  },
};

export function seatsLabel(event: CalEvent): string {
  if (event.registered) return 'Estás inscripto';
  return event.remaining === 0 ? 'Cupo completo' : `${event.remaining} de ${event.capacity} cupos libres`;
}

// Texto para el tooltip y lectores de pantalla.
export function describe(event: CalEvent): string {
  return `${event.time} hs · ${event.title} · ${event.place} · ${seatsLabel(event)}`;
}

// Arma la URL de la agenda conservando vista, fecha y filtros.
export function agendaHref(state: { view: View; day: string; kinds: EventKind[] }, change: Partial<{ view: View; day: string; kinds: EventKind[] }> = {}): string {
  const next = { ...state, ...change };
  const params = new URLSearchParams();
  if (next.view !== 'mes') params.set('vista', next.view);
  params.set('fecha', next.day);
  if (next.kinds.length !== ALL_KINDS.length) params.set('tipos', next.kinds.length ? next.kinds.join(',') : 'ninguno');
  return `/agenda?${params.toString()}`;
}

export function toggleKind(kinds: EventKind[], kind: EventKind): EventKind[] {
  const next = kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind];
  return ALL_KINDS.filter((k) => next.includes(k));
}
