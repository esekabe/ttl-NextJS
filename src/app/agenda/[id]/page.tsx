import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { RegistrationPanel } from '@/components/client/registration-panel';
import { Icon } from '@/components/icons';
import { Badge } from '@/components/ui';
import { formatDate, isoDay } from '@/lib/dates';
import { EVENT_KIND_LABELS, type EventKind } from '@/lib/types';
import { hasRole } from '@/server/auth';
import { RoleName } from '@/server/enums';
import { HttpError } from '@/server/errors';
import { getEvent, isRegistered } from '@/server/events';
import { getCurrentUser } from '@/server/session';
import { getPreferences } from '@/server/users';
import { parseUuid } from '@/server/validation';

async function load(id: string) {
  try {
    return await getEvent(parseUuid(id));
  } catch (error) {
    if (error instanceof HttpError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const event = await load((await params).id);
  return { title: event.title, description: event.description.slice(0, 160) };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, user] = await Promise.all([load(id), getCurrentUser()]);
  const [registered, prefs] = user
    ? await Promise.all([isRegistered(event.id, user.id), getPreferences(user.id)])
    : [false, null];
  const isFull = !registered && event.remaining === 0;
  // Editores y administradores, o el líder que la organiza (la API vuelve a verificarlo al guardar).
  const canEdit = !!user && (hasRole(user, RoleName.EDITOR, RoleName.ADMIN) || (hasRole(user, RoleName.LIDER) && event.organizerId === user.id));
  const calendarHref = `/agenda?fecha=${isoDay(event.date)}`;

  return (
    <article className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href={calendarHref} className="flex w-fit items-center gap-1 text-sm font-medium text-primary">
          <Icon name="back" width={16} height={16} /> Agenda
        </Link>
        {canEdit ? (
          <Link
            href={`/admin/agenda/${event.id}?volver=${encodeURIComponent(`/agenda/${event.id}`)}`}
            className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-light">
            <Icon name="edit" width={16} height={16} /> Editar actividad
          </Link>
        ) : null}
      </div>
      <div>
        <Badge>{EVENT_KIND_LABELS[event.kind as EventKind]}</Badge>
      </div>
      <h1 className="text-2xl font-bold">{event.title}</h1>
      <ul className="space-y-2 rounded-card bg-primary-light p-4 text-text">
        <li className="flex items-center gap-2">
          <Icon name="calendar" width={18} height={18} /> {formatDate(event.date)} · {event.time} hs
        </li>
        <li className="flex items-center gap-2">
          <Icon name="pin" width={18} height={18} /> {event.place}
        </li>
        <li className={`flex items-center gap-2 ${isFull ? 'font-semibold text-danger' : ''}`}>
          <Icon name="seats" width={18} height={18} /> {isFull ? 'Cupo completo' : `${event.remaining} lugares de ${event.capacity}`}
        </li>
      </ul>
      <p className="whitespace-pre-line leading-relaxed">{event.description}</p>
      <RegistrationPanel eventId={event.id} registered={registered} isFull={isFull} isLoggedIn={!!user} remindersOn={!!prefs?.events} />
    </article>
  );
}
