import { Card, Muted, PageTitle, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { PRAYER_STATUS_LABELS, type PrayerStatus, type Role } from '@/lib/types';
import { dashboard } from '@/server/admin';
import { requireUser } from '@/server/session';

import { visibleSections } from './sections';

export default async function AdminHome() {
  const user = await requireUser('/admin');
  const roles = user.roles as Role[];
  const isAdmin = roles.includes('ADMIN');
  const data = isAdmin ? await dashboard() : null;
  const sections = visibleSections(roles).filter((section) => section.href !== '/admin');

  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión"
        subtitle={
          isAdmin
            ? 'Tenés acceso completo al panel.'
            : roles.includes('EDITOR')
              ? 'Tenés acceso a contenidos, agenda y avisos.'
              : 'Podés ver y editar las actividades que organizás y sus inscriptos.'
        }>
        Hola, {user.name}
      </PageTitle>

      {data ? (
        <>
          <SectionTitle>Resumen</SectionTitle>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: 'Personas', value: data.users },
              { label: 'Prédicas publicadas', value: data.publishedSermons },
              { label: 'Noticias publicadas', value: data.publishedNews },
              { label: 'Solicitudes de datos pendientes', value: data.pendingDataRequests },
            ].map((item) => (
              <Card key={item.label}>
                <Muted>{item.label}</Muted>
                <p className="text-3xl font-bold text-primary">{item.value}</p>
              </Card>
            ))}
          </div>
          <Card>
            <p className="font-semibold">Peticiones de oración por estado</p>
            <ul className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
              {Object.entries(data.prayerRequestsByStatus).map(([status, count]) => (
                <li key={status} className="rounded-lg bg-primary-light px-3 py-2">
                  <span className="block text-muted">{PRAYER_STATUS_LABELS[status as PrayerStatus]}</span>
                  <span className="text-lg font-bold">{count}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <p className="font-semibold">Próximas actividades</p>
            {data.upcomingEvents.length === 0 ? (
              <Muted>No hay actividades próximas.</Muted>
            ) : (
              <ul className="divide-y divide-border">
                {data.upcomingEvents.map((event) => (
                  <li key={event.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>
                      {formatDate(event.date)} · {event.title}
                    </span>
                    <span className="font-semibold">
                      {event.registeredCount}/{event.capacity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}

      <SectionTitle>Secciones</SectionTitle>
      <div className="grid gap-3 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.href} href={section.href} label={section.title}>
            <p className="font-semibold">{section.title}</p>
            <Muted>{section.text}</Muted>
          </Card>
        ))}
      </div>
    </div>
  );
}
