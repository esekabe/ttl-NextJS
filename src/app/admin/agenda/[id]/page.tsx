import { notFound } from 'next/navigation';

import { EventEditor } from '@/components/admin/events';
import { BackLink, Card, Forbidden, Muted, PageTitle, SectionTitle } from '@/components/ui';
import { isValidDay } from '@/lib/calendar';
import { formatDateTime, isoDay } from '@/lib/dates';
import { listUsers } from '@/server/admin';
import { hasRole } from '@/server/auth';
import { RoleName } from '@/server/enums';
import { HttpError } from '@/server/errors';
import { attendees, getEvent } from '@/server/events';
import { requireRole } from '@/server/session';
import { parseUuid } from '@/server/validation';

// Sólo se aceptan rutas internas de la agenda o del panel como destino de vuelta.
function safeReturn(value: string | undefined): string | null {
  return value && /^\/(agenda|admin\/agenda)(\?|$|\/)/.test(value) && !value.startsWith('//') ? value : null;
}

export default async function EditarActividad({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fecha?: string; hora?: string; volver?: string }>;
}) {
  const { id } = await params;
  const { fecha, hora, volver } = await searchParams;
  const returnTo = safeReturn(volver);
  const { user, allowed } = await requireRole(`/admin/agenda/${id}`, [RoleName.EDITOR, RoleName.ADMIN, RoleName.LIDER]);
  if (!allowed) return <Forbidden />;
  const isEditor = hasRole(user, RoleName.EDITOR, RoleName.ADMIN);
  const isNew = id === 'nueva';
  if (isNew && !isEditor) return <Forbidden />;

  let event = null;
  if (!isNew) {
    try {
      event = await getEvent(parseUuid(id));
    } catch (error) {
      if (error instanceof HttpError && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    }
    // Un líder sólo gestiona las actividades que organiza (la API también lo verifica).
    if (!isEditor && event.organizerId !== user.id) return <Forbidden />;
  }

  const [leaders, list] = await Promise.all([
    isEditor ? listUsers({ role: RoleName.LIDER, limit: 100 }) : Promise.resolve([]),
    event ? attendees(user, event.id) : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-4">
      <BackLink href={returnTo ?? '/admin/agenda'}>{returnTo?.startsWith('/agenda/') ? 'Volver a la actividad' : returnTo?.startsWith('/agenda') ? 'Volver al calendario' : 'Agenda'}</BackLink>
      <PageTitle overline="Gestión">{isNew ? 'Nueva actividad' : event!.title}</PageTitle>
      <EventEditor
        id={event?.id ?? null}
        canChooseLeader={isEditor}
        returnTo={returnTo}
        registered={event?.registeredCount ?? 0}
        leaders={leaders.map((leader) => ({ id: leader.id, name: leader.name }))}
        initial={{
          title: event?.title ?? '',
          kind: (event?.kind as 'REUNION' | 'EVENTO' | 'CONFERENCIA') ?? 'REUNION',
          capacity: event ? String(event.capacity) : '',
          date: event ? isoDay(event.date) : isValidDay(fecha) ? fecha : '',
          time: event?.time ?? (hora && /^([01]\d|2[0-3]):[0-5]\d$/.test(hora) ? hora : ''),
          place: event?.place ?? '',
          description: event?.description ?? '',
          organizerId: event?.organizerId ?? '',
        }}
      />
      {event ? (
        <>
          <SectionTitle>
            Inscriptos ({event.registeredCount} de {event.capacity})
          </SectionTitle>
          {list.length === 0 ? (
            <Muted>Todavía no hay inscriptos.</Muted>
          ) : (
            <>
              <a
                href={`/api/v1/events/${event.id}/registrations.csv`}
                className="inline-flex min-h-12 items-center rounded-card bg-primary-light px-4 font-semibold text-primary">
                Descargar lista (CSV)
              </a>
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((person) => (
                  <li key={person.userId}>
                    <Card>
                      <p className="font-semibold">{person.name}</p>
                      <Muted>{person.email}</Muted>
                      {person.phone ? <Muted>{person.phone}</Muted> : null}
                      <Muted>Inscripto el {formatDateTime(person.registeredAt)}</Muted>
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
