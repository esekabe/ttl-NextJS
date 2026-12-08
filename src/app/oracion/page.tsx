import type { Metadata } from 'next';

import { ConsentSwitch } from '@/components/client/prayer-form';
import { Badge, ButtonLink, Card, Muted, Notice, PageTitle, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { PRAYER_STATUS_LABELS, type PrayerStatus } from '@/lib/types';
import { listSlots, myRequests } from '@/server/prayer';
import { getCurrentUser } from '@/server/session';

export const metadata: Metadata = { title: 'Casa de Oración' };

export default async function OracionPage({ searchParams }: { searchParams: Promise<{ enviada?: string }> }) {
  const { enviada } = await searchParams;
  const user = await getCurrentUser();
  const [slots, requests] = await Promise.all([listSlots(), user ? myRequests(user.id) : Promise.resolve([])]);

  return (
    <div className="space-y-4">
      <PageTitle>Casa de Oración</PageTitle>
      {enviada ? <Notice kind="ok">Recibimos tu petición. Vamos a orar por vos.</Notice> : null}
      <p className="leading-relaxed">
        Orar por otros es parte de la vida de TTL. Compartí tu pedido y lo llevaremos delante de Dios con cuidado y privacidad.
      </p>

      <SectionTitle>Encuentros de oración</SectionTitle>
      <Muted>Horarios sujetos a confirmación por parte de TTL.</Muted>
      <ul className="space-y-3">
        {slots.map((slot) => (
          <li key={slot.id}>
            <Card>
              <p className="font-semibold">{slot.title}</p>
              <Muted>
                {slot.day} · {slot.time} hs
              </Muted>
              <Muted>{slot.place}</Muted>
            </Card>
          </li>
        ))}
      </ul>

      <ButtonLink href={user ? '/oracion/nueva' : '/ingresar?next=/oracion/nueva'} className="w-full">
        {user ? 'Nueva petición privada' : 'Ingresá para enviar una petición'}
      </ButtonLink>

      {user ? (
        <>
          <SectionTitle>Mis peticiones</SectionTitle>
          {requests.length === 0 ? (
            <Muted>Todavía no enviaste peticiones.</Muted>
          ) : (
            <ul className="space-y-3">
              {requests.map((request) => (
                <li key={request.id}>
                  <Card>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={request.status === 'CERRADA' ? 'success' : 'neutral'}>
                        {PRAYER_STATUS_LABELS[request.status as PrayerStatus]}
                      </Badge>
                      <Muted>{formatDate(request.createdAt)}</Muted>
                    </div>
                    <p className="whitespace-pre-line">{request.text}</p>
                    <ConsentSwitch id={request.id} initial={request.shareWithCommunity} />
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
