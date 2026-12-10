import Link from 'next/link';

import { isoDay } from '@/lib/dates';
import { longDayTitle, monthShort } from '@/lib/calendar';
import type { AuthUser } from '@/server/auth';
import { getLive, listNews, listSermons } from '@/server/content';
import { listEvents, myRegistrations } from '@/server/events';

import { PtIcon, type PtIconName } from './pt-icon';

// Inicio de Mi TTL con el diseño de la maqueta v7: saludo, accesos, próximos encuentros y novedades.
const SHORTCUTS: { href: string; icon: PtIconName; title: string; text: string }[] = [
  { href: '/agenda', icon: 'calendar', title: 'Agenda', text: 'Encuentros y actividades de la casa. Inscribite con un toque.' },
  { href: '/contenido', icon: 'book', title: 'Crecer en la Palabra', text: 'Prédicas, series y novedades para tu camino.' },
  { href: '/oracion', icon: 'heart', title: 'Conectar y oración', text: 'Casa de Oración y peticiones privadas.' },
];

export async function PortalHome({ user }: { user: AuthUser }) {
  const [events, mine, sermons, news, live] = await Promise.all([
    listEvents({ limit: 4 }),
    myRegistrations(user.id),
    listSermons(null, { limit: 1 }),
    listNews(null, { limit: 2 }),
    getLive(),
  ]);
  const registered = new Set(mine.map((event) => event.id));
  const firstName = user.name.split(' ')[0];

  return (
    <>
      {live.isLive && live.url ? (
        <section className="pt-card flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="pt-status">● En vivo</span>
            <h2 className="mt-2">{live.title ?? 'Transmisión en vivo'}</h2>
          </div>
          <a className="pt-btn" href={live.url} target="_blank" rel="noopener noreferrer">
            Ver transmisión ↗
          </a>
        </section>
      ) : null}

      <section className="pt-hero">
        <div>
          <div className="pt-overline">Bienvenido a casa</div>
          <h1>Hola, {firstName}.</h1>
          <p>Compartamos la vida, crezcamos en la Palabra y encontremos juntos nuestro lugar en la casa.</p>
          <Link className="pt-btn alt" href="/agenda">
            Ver mi agenda ↗
          </Link>
        </div>
      </section>

      <div className="pt-grid">
        {SHORTCUTS.map((item) => (
          <section key={item.href} className="pt-card">
            <div className="pt-icon">
              <PtIcon name={item.icon} size={23} />
            </div>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <Link className="pt-btn alt" href={item.href}>
              Explorar ↗
            </Link>
          </section>
        ))}
      </div>

      <div className="pt-two">
        <section className="pt-card">
          <div className="pt-sectionhead">
            <h2>Próximos encuentros</h2>
          </div>
          {events.length === 0 ? <p className="pt-empty">No hay encuentros publicados por ahora.</p> : null}
          {events.map((event) => {
            const day = isoDay(event.date);
            const isMine = registered.has(event.id);
            return (
              <div key={event.id} className="pt-row">
                <div className="pt-date">
                  {Number(day.slice(8, 10))}
                  <small>{monthShort(day)}</small>
                </div>
                <div className="pt-grow">
                  <strong>{event.title}</strong>
                  <span className="pt-muted first-letter:uppercase">
                    {longDayTitle(day).split(' ')[0]} · {event.time} · {event.place}
                  </span>
                </div>
                {isMine ? (
                  <Link className="pt-status" href={`/agenda/${event.id}`}>
                    ✓ Inscripto
                  </Link>
                ) : (
                  <Link className="pt-btn alt sm" href={`/agenda/${event.id}`}>
                    {event.remaining === 0 ? 'Ver' : 'Inscribirme'}
                  </Link>
                )}
              </div>
            );
          })}
          <div className="mt-3">
            <Link className="pt-btn alt" href="/agenda">
              Ver agenda completa
            </Link>
          </div>
        </section>

        <section className="pt-card">
          <h2>La vida de la casa</h2>
          <p>Cuatro prácticas, un mismo centro. Hechos 2:42.</p>
          <div className="pt-pillars">
            <span>Comunión</span>
            <span>Oración</span>
            <span>Partimiento del pan</span>
            <span>Doctrina</span>
          </div>
          <p className="pt-note">Cristo y Su presencia en el centro.</p>
        </section>
      </div>

      <section className="pt-card">
        <div className="pt-sectionhead">
          <h2>Novedades</h2>
        </div>
        {sermons[0] ? (
          <div className="pt-row">
            <div className="pt-grow">
              <strong>Nueva prédica: {sermons[0].title}</strong>
              <span className="pt-muted">
                {sermons[0].series} · {sermons[0].speaker}
              </span>
            </div>
            <Link className="pt-btn alt sm" href={`/contenido/predicas/${sermons[0].id}`}>
              Ver
            </Link>
          </div>
        ) : null}
        {news.map((post) => (
          <div key={post.id} className="pt-row">
            <div className="pt-grow">
              <strong>{post.title}</strong>
              <span className="pt-muted line-clamp-1">{post.body}</span>
            </div>
            <Link className="pt-btn alt sm" href="/contenido?tab=noticias">
              Ver
            </Link>
          </div>
        ))}
        {!sermons[0] && news.length === 0 ? <p className="pt-empty">Sin novedades por ahora.</p> : null}
      </section>
    </>
  );
}
