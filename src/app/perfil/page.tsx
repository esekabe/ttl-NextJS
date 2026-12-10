import type { Metadata } from 'next';

import { CancelRegistrationButton, DataRequestButtons, LogoutButton, NotificationPreferences, PhoneForm } from '@/components/client/profile';
import { ButtonLink, Card, EmptyState, Muted, PageTitle, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { PRAYER_STATUS_LABELS, ROLE_LABELS, type PrayerStatus, type Role } from '@/lib/types';
import { profile } from '@/server/auth';
import { myRegistrations } from '@/server/events';
import { myRequests } from '@/server/prayer';
import { getCurrentUser } from '@/server/session';
import { dataRequests, favorites } from '@/server/users';

export const metadata: Metadata = { title: 'Mi perfil' };

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-4">
        <EmptyState title="Creá tu cuenta" text="Con una cuenta podés inscribirte a actividades, guardar favoritos y enviar peticiones de oración." />
        <ButtonLink href="/ingresar" className="w-full">
          Crear cuenta o ingresar
        </ButtonLink>
      </div>
    );
  }

  const [me, registrations, favs, prayers, requests] = await Promise.all([
    profile(user.id),
    myRegistrations(user.id),
    favorites(user.id),
    myRequests(user.id),
    dataRequests(user.id),
  ]);
  const roles = me.roles as Role[];
  const panelText = [
    roles.some((r) => r === 'EDITOR' || r === 'ADMIN') ? 'contenidos, agenda y avisos' : null,
    roles.includes('ADMIN') ? 'personas, oración y auditoría' : null,
    roles.includes('LIDER') ? 'tus actividades e inscriptos' : null,
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <PageTitle overline="Mi TTL / Mi perfil">Mi perfil</PageTitle>
      <Card>
        <h2 className="text-xl font-bold">{me.name}</h2>
        <Muted>{me.email}</Muted>
        <Muted>{roles.map((role) => ROLE_LABELS[role]).join(' · ')}</Muted>
        <div className="pt-2">
          <PhoneForm initial={me.phone} />
        </div>
        <div className="pt-2">
          <LogoutButton />
        </div>
      </Card>

      {panelText.length > 0 ? (
        <Card>
          <p className="font-semibold">Panel de administración</p>
          <Muted>Acceso a {panelText.join(', ')}.</Muted>
          <ButtonLink href="/admin">Abrir el panel</ButtonLink>
        </Card>
      ) : null}

      {roles.includes('PASTORAL') ? (
        <Card>
          <p className="font-semibold">Bandeja pastoral</p>
          <Muted>Peticiones de oración asignadas a vos.</Muted>
          <ButtonLink href="/pastoral">Abrir la bandeja</ButtonLink>
        </Card>
      ) : null}

      <SectionTitle>Mis actividades</SectionTitle>
      {registrations.length === 0 ? (
        <Muted>Todavía no tenés inscripciones.</Muted>
      ) : (
        registrations.map((event) => (
          <Card key={event.id}>
            <p className="font-semibold">{event.title}</p>
            <Muted>
              {formatDate(event.date)} · {event.time} hs
            </Muted>
            <CancelRegistrationButton eventId={event.id} title={event.title} />
          </Card>
        ))
      )}

      <SectionTitle>Mis peticiones de oración</SectionTitle>
      {prayers.length === 0 ? (
        <Muted>No enviaste peticiones.</Muted>
      ) : (
        prayers.map((prayer) => (
          <Card key={prayer.id} href="/oracion">
            <p className="font-semibold">Estado: {PRAYER_STATUS_LABELS[prayer.status as PrayerStatus]}</p>
            <Muted>Enviada el {formatDate(prayer.createdAt)}</Muted>
          </Card>
        ))
      )}

      <SectionTitle>Favoritos</SectionTitle>
      {favs.length === 0 ? (
        <Muted>Marcá prédicas con el corazón para verlas aquí.</Muted>
      ) : (
        favs.map(({ sermon }) => (
          <Card key={sermon.id} href={`/contenido/predicas/${sermon.id}`}>
            <p className="font-semibold">{sermon.title}</p>
            <Muted>{sermon.speaker}</Muted>
          </Card>
        ))
      )}

      <SectionTitle>Avisos</SectionTitle>
      <Card>
        <NotificationPreferences initial={me.notificationPreferences ?? { events: false, sermons: false, news: false, prayer: false }} />
      </Card>

      <SectionTitle>Mis datos</SectionTitle>
      <Card>
        <DataRequestButtons count={requests.length} />
      </Card>
    </div>
  );
}
