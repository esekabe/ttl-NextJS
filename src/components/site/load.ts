import 'server-only';

import { isoDay } from '@/lib/dates';
import type { EventKind } from '@/lib/types';
import { listEvents } from '@/server/events';

import type { PublicEvent } from './public-site';

// Próximos encuentros para la agenda del sitio público (datos públicos: sin inscriptos ni datos personales).
export async function loadPublicEvents(): Promise<PublicEvent[]> {
  const rows = await listEvents({ limit: 8 });
  return rows.map((event) => ({
    id: event.id,
    title: event.title,
    kind: event.kind as EventKind,
    day: isoDay(event.date),
    time: event.time,
    place: event.place,
    description: event.description,
    capacity: event.capacity,
    remaining: event.remaining,
  }));
}
