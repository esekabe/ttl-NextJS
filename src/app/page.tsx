import Link from 'next/link';

import { Icon } from '@/components/icons';
import { Badge, ButtonLink, Card, Muted, SectionTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { EVENT_KIND_LABELS, type EventKind } from '@/lib/types';
import { getLive, listNews, listSermons } from '@/server/content';
import { listEvents } from '@/server/events';
import { getCurrentUser } from '@/server/session';

export default async function HomePage() {
  const [user, events, sermons, news, live] = await Promise.all([
    getCurrentUser(),
    listEvents({ limit: 1 }),
    listSermons(null, { limit: 1 }),
    listNews(null, { limit: 1 }),
    getLive(),
  ]);
  const nextEvent = events[0] ?? null;
  const latestSermon = sermons[0] ?? null;
  const latestNews = news[0] ?? null;

  return (
    <div className="space-y-4">
      <section className="space-y-1.5 rounded-2xl bg-primary p-5 text-white">
        <h1 className="text-2xl font-bold">Hola, {user?.name}</h1>
        <p className="opacity-90">Conectar, crecer y servir. Encontrá tu próximo paso.</p>
      </section>

      {live.isLive && live.url ? (
        <Card className="border-2 border-danger">
          <Badge tone="danger">EN VIVO</Badge>
          <p className="font-semibold">{live.title ?? 'Transmisión en vivo'}</p>
          <a
            href={live.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-card bg-primary px-4 font-semibold text-white">
            <Icon name="play" filled width={18} height={18} /> Ver transmisión
          </a>
        </Card>
      ) : null}

      <SectionTitle>Próximo encuentro</SectionTitle>
      {nextEvent ? (
        <Card href={`/agenda/${nextEvent.id}`} label={`Ver ${nextEvent.title}`}>
          <p className="font-semibold">{nextEvent.title}</p>
          <Muted>
            {formatDate(nextEvent.date)} · {nextEvent.time} hs · {EVENT_KIND_LABELS[nextEvent.kind as EventKind]}
          </Muted>
          <Muted>{nextEvent.place}</Muted>
        </Card>
      ) : (
        <Muted>Por ahora no hay actividades publicadas.</Muted>
      )}

      <div className="grid grid-cols-2 gap-3">
        <ButtonLink href="/agenda" variant="secondary">
          Ver agenda
        </ButtonLink>
        <ButtonLink href="/oracion">Pedir oración</ButtonLink>
      </div>

      <SectionTitle>Última prédica</SectionTitle>
      {latestSermon ? (
        <Card href={`/contenido/predicas/${latestSermon.id}`} label={`Ver prédica ${latestSermon.title}`}>
          <p className="font-semibold">{latestSermon.title}</p>
          <Muted>
            {latestSermon.series} · {latestSermon.speaker}
          </Muted>
        </Card>
      ) : (
        <Muted>Todavía no hay prédicas publicadas.</Muted>
      )}

      <SectionTitle>Novedades</SectionTitle>
      {latestNews ? (
        <Card>
          <p className="font-semibold">{latestNews.title}</p>
          <Muted className="whitespace-pre-line">{latestNews.body}</Muted>
          <Link href="/contenido?tab=noticias" className="text-sm font-medium text-primary hover:underline">
            Ver todas las noticias
          </Link>
        </Card>
      ) : (
        <Muted>Sin novedades por ahora.</Muted>
      )}

    </div>
  );
}
