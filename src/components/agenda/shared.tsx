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
  /** Si la persona puede editarla: editores y administradores, o el líder que la organiza. */
  canEdit: boolean;
};

export const ALL_KINDS: EventKind[] = ['REUNION', 'EVENTO', 'CONFERENCIA'];

// Paleta monocromática de la maqueta v7: cada tipo de actividad es un tono de gris.
// Las actividades en las que estás inscripto llevan ✓.
export const KIND_STYLES: Record<EventKind, { label: string; chip: string; dot: string }> = {
  REUNION: { label: 'Reuniones', chip: 'bg-[#292929] border-[#292929] text-white', dot: 'bg-[#292929]' },
  EVENTO: { label: 'Eventos', chip: 'bg-[#5a5a5a] border-[#5a5a5a] text-white', dot: 'bg-[#5a5a5a]' },
  CONFERENCIA: { label: 'Conferencias', chip: 'bg-[#8c8c8c] border-[#8c8c8c] text-white', dot: 'bg-[#8c8c8c]' },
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

// Enlaces al panel de administración que vuelven a la agenda (al mismo día) al guardar.
export function createHref(day: string, returnTo: string, time?: string): string {
  return `/admin/agenda/nueva?fecha=${day}${time ? `&hora=${time}` : ''}&volver=${encodeURIComponent(returnTo)}`;
}

export function editHref(id: string, returnTo: string): string {
  return `/admin/agenda/${id}?volver=${encodeURIComponent(returnTo)}`;
}
