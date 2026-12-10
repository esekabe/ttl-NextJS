'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { longDayTitle, monthShort } from '@/lib/calendar';
import { EVENT_KIND_LABELS, type EventKind } from '@/lib/types';

// Sitio público de TTL Iglesia con el diseño y los textos de la maqueta v7.
// La agenda muestra las actividades reales de la base; inscribirse lleva a ingresar a Mi TTL.

export type PublicEvent = {
  id: string;
  title: string;
  kind: EventKind;
  day: string; // AAAA-MM-DD
  time: string;
  place: string;
  description: string;
  capacity: number;
  remaining: number;
};

const LINKS = {
  official: 'https://linktr.ee/ttliglesia',
  welcome: 'https://docs.google.com/forms/d/e/1FAIpQLSd0eSiAeYU1eXIZGJnDkKm4Dd0GA2bqcfRKPyc0vHIhU4jWgg/viewform',
  serve: 'https://forms.gle/o6PNyz3x6jXyr9FN7',
  prayer: 'https://drive.google.com/file/d/1zWhxEFeKRJ4_CglJY12epjfqQIKFTS_s/view?usp=drive_link',
  youth: 'https://ttlhostoffire.com.ar/',
  youtube: 'https://www.youtube.com/channel/UCsveEdvbn73sDTvrxuDAgaA',
  training: 'https://ttltraining.com/',
  maps: 'https://www.google.com/maps/search/?api=1&query=TTL+Iglesia+C%C3%B3rdoba+Argentina',
};

type InfoKey = 'oracion' | 'jovenes' | 'servir' | 'conectar' | 'nosotros';

const INFO: Record<InfoKey, { title: string; text: string; action: string; url: string }> = {
  oracion: {
    title: 'Casa de Oración',
    text: 'Un espacio para detenernos, adorar a Jesús e interceder juntos. Consultá la programación vigente a través de los canales de la casa.',
    action: 'Consultar horarios oficiales',
    url: LINKS.prayer,
  },
  jovenes: {
    title: 'Host of Fire',
    text: 'Comunidad de jóvenes de TTL. Host Experience se reúne el segundo y cuarto sábado de cada mes a las 19:30 h. Confirmá fechas especiales en su sitio.',
    action: 'Visitar Host of Fire',
    url: LINKS.youth,
  },
  servir: {
    title: 'Serví con nosotros',
    text: 'Si querés poner tus dones al servicio de Dios y de la comunidad, completá el formulario oficial de voluntariado.',
    action: 'Formulario de voluntariado',
    url: LINKS.serve,
  },
  conectar: {
    title: 'Queremos conocerte.',
    text: '¿Es tu primera vez en TTL? Nos encantaría saber de vos. Completá el formulario oficial de bienvenida y el equipo se pondrá en contacto.',
    action: 'Completar formulario oficial',
    url: LINKS.welcome,
  },
  nosotros: {
    title: 'Una familia centrada en Jesús.',
    text: 'Una comunidad que busca Su presencia, crece en la Palabra y desea servir a otros. Te invitamos a conocer la casa y compartir una Experiencia TTL.',
    action: 'Conocer los canales oficiales',
    url: LINKS.official,
  },
};

type PillarKey = 'doctrina' | 'oracion' | 'comunion' | 'pan';

const PILLARS: { key: PillarKey; index: string; title: string; text: string }[] = [
  { key: 'doctrina', index: '01 · La Palabra', title: 'Doctrina', text: 'Crecer en la enseñanza y la fe.' },
  { key: 'oracion', index: '02 · Su presencia', title: 'Oraciones', text: 'Buscar a Dios juntos.' },
  { key: 'comunion', index: '03 · La familia', title: 'Comunión', text: 'Compartir la vida en comunidad.' },
  { key: 'pan', index: '04 · La mesa', title: 'Partimiento del pan', text: 'Una vida compartida alrededor de Cristo.' },
];

const PILLAR_VIEWS: Record<PillarKey, { title: string; text: string; links: [string, string][] }> = {
  doctrina: { title: 'Crecer en la Palabra', text: 'Conocé las enseñanzas de la casa y los recursos de formación.', links: [['Mensajes', '#mensajes'], ['TTL Training', LINKS.training]] },
  oracion: { title: 'Un lugar para buscar a Dios', text: 'Conocé los espacios de oración, intercesión y adoración.', links: [['Casa de Oración', '#agenda'], ['Mensajes y adoración', '#mensajes']] },
  comunion: {
    title: 'Compartí la vida en la casa',
    text: 'Conectá con TTL, conocé la comunidad y encontrá espacios para toda la familia.',
    links: [['Hogares · quiero conectar', '#visita'], ['Host · jóvenes', '#comunidad'], ['Kids y Antorchas · consultar', '#visita']],
  },
  pan: { title: 'Una mesa compartida', text: 'Conocé cómo participar de los encuentros y servir en comunidad.', links: [['Próximos encuentros', '#agenda'], ['Quiero servir', '#comunidad']] },
};

const FILTERS: { value: EventKind | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'REUNION', label: 'Reuniones' },
  { value: 'EVENTO', label: 'Eventos' },
  { value: 'CONFERENCIA', label: 'Conferencias' },
];

const NAV: [string, string][] = [
  ['#nosotros', 'Nuestra casa'],
  ['#vida', 'Vida de la casa'],
  ['#agenda', 'Encuentros'],
  ['#mensajes', 'Mensajes'],
  ['#visita', 'Contacto'],
];

function Brandmark() {
  return <span className="ttl-brandmark" role="img" aria-label="TTL Iglesia — Una familia de fe" />;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span className="dot" /> {children}
    </div>
  );
}

type Panel = { kind: 'info'; key: InfoKey } | { kind: 'event'; event: PublicEvent };

export function PublicSite({ events, loggedIn }: { events: PublicEvent[]; loggedIn: boolean }) {
  const [filter, setFilter] = useState<EventKind | 'all'>('all');
  const [pillar, setPillar] = useState<PillarKey>('comunion');
  const [panel, setPanel] = useState<Panel | null>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const portalHref = loggedIn ? '/' : '/ingresar';
  const portalLabel = loggedIn ? 'Ir a Mi TTL ↗' : 'Ingresar a Mi TTL ↗';
  const signupHref = (id: string) => (loggedIn ? `/agenda/${id}` : `/ingresar?next=${encodeURIComponent(`/agenda/${id}`)}`);

  const open = (next: Panel) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setPanel(next);
  };
  const close = () => {
    setPanel(null);
    openerRef.current?.focus?.();
  };

  // Panel lateral: bloquea el scroll de fondo, enfoca el botón de cerrar y se cierra con Escape.
  useEffect(() => {
    if (!panel) return;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [panel]);

  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };
  const view = PILLAR_VIEWS[pillar];

  return (
    <div className="ttl-site" id="ttl-public">
      <div className="top">
        Una iglesia en Córdoba, Argentina · <a href="#agenda">Encontrá tu próximo encuentro ↗</a>
      </div>
      <header className="header">
        <div className="wrap nav">
          <a className="logo" href="#inicio" aria-label="TTL Iglesia inicio">
            <Brandmark />
          </a>
          <nav className="navlinks" id="nav" aria-label="Principal">
            {NAV.map(([href, label]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
            <Link className="public-login" href={portalHref}>
              Mi TTL ↗
            </Link>
          </nav>
          <Link className="btn" href={portalHref}>
            {portalLabel}
          </Link>
          <details className="native-mobile" ref={menuRef}>
            <summary aria-label="Menú principal">☰</summary>
            <nav aria-label="Menú móvil">
              {NAV.map(([href, label]) => (
                <a key={href} href={href} onClick={closeMenu}>
                  {label}
                </a>
              ))}
              <Link className="public-login" href={portalHref}>
                Mi TTL ↗
              </Link>
            </nav>
          </details>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-content">
              <Eyebrow>Bienvenido a TTL Iglesia</Eyebrow>
              <h1>
                Una casa para
                <br />
                <em>Su presencia.</em>
              </h1>
              <p>Somos una familia que ama a Jesús, busca Su presencia y desea vivir el propósito de Dios en comunidad.</p>
              <div className="actions">
                <a className="btn light" href="#visita">
                  Es mi primera vez <span>↗</span>
                </a>
                <a className="btn ghost" href="#mensajes">
                  ▷ &nbsp; Ver mensajes
                </a>
              </div>
            </div>
            <div className="hero-meta">
              Córdoba · Argentina
              <br />
              Jesús en el centro.
            </div>
          </div>
        </section>

        <div className="wrap quick">
          <a href="#agenda">
            <span className="circle">◷</span>
            <div>
              <b>Próximos encuentros</b>
              <small>Compartí tiempo con nosotros</small>
            </div>
            <span className="arrow">↗</span>
          </a>
          <a
            href="#comunidad"
            onClick={(e) => {
              e.preventDefault();
              open({ kind: 'info', key: 'oracion' });
            }}>
            <span className="circle">✧</span>
            <div>
              <b>Casa de Oración</b>
              <small>Un tiempo para buscar a Dios</small>
            </div>
            <span className="arrow">↗</span>
          </a>
          <a
            href="#comunidad"
            onClick={(e) => {
              e.preventDefault();
              open({ kind: 'info', key: 'conectar' });
            }}>
            <span className="circle">♡</span>
            <div>
              <b>Quiero conectar</b>
              <small>Encontrá tu lugar en la casa</small>
            </div>
            <span className="arrow">↗</span>
          </a>
        </div>

        <section className="section wrap" id="nosotros">
          <div className="intro">
            <Eyebrow>Nuestra esencia</Eyebrow>
            <h2>
              Más que asistir a una iglesia.
              <br />
              <em>Ser parte de una familia.</em>
            </h2>
            <p>
              Creemos en una vida centrada en Jesús. Queremos preparar un lugar para Él, crecer juntos en la Palabra y expresar Su amor a quienes nos
              rodean.
            </p>
            <div style={{ marginTop: 24 }}>
              <button type="button" className="btn outline" onClick={() => open({ kind: 'info', key: 'nosotros' })}>
                Conocé nuestra casa ↗
              </button>
            </div>
          </div>
        </section>

        <section className="section wrap house-section" id="vida">
          <div className="section-head">
            <div>
              <Eyebrow>Hechos 2:42 · La vida de la casa</Eyebrow>
              <h2>
                Cuatro prácticas.
                <br />
                <em>Un mismo centro.</em>
              </h2>
            </div>
            <p>La doctrina, las oraciones, la comunión y el partimiento del pan dan forma a la vida de la casa. Todo nace de Cristo y Su presencia.</p>
          </div>
          <div className="house-layout">
            <svg className="house-wheel" viewBox="0 0 340 340" role="img" aria-label="Cuatro prácticas alrededor de Cristo y Su presencia">
              <path d="M170 170 L57 57 A160 160 0 0 1 283 57 Z" fill="#a1a1a1" stroke="#f4f4f4" strokeWidth="4" />
              <path d="M170 170 L283 57 A160 160 0 0 1 283 283 Z" fill="#a8a8a8" stroke="#f4f4f4" strokeWidth="4" />
              <path d="M170 170 L283 283 A160 160 0 0 1 57 283 Z" fill="#bababa" stroke="#f4f4f4" strokeWidth="4" />
              <path d="M170 170 L57 283 A160 160 0 0 1 57 57 Z" fill="#bababa" stroke="#f4f4f4" strokeWidth="4" />
              <g fill="#333333" fontSize="14" fontWeight="700" textAnchor="middle">
                <text x="170" y="53">
                  Doctrina
                </text>
                <text x="280" y="175">
                  Oraciones
                </text>
                <text x="170" y="280">
                  Partimiento
                </text>
                <text x="170" y="298">
                  del pan
                </text>
                <text x="59" y="175">
                  Comunión
                </text>
              </g>
              <circle cx="170" cy="170" r="65" fill="#dbdbdb" stroke="#f4f4f4" strokeWidth="4" />
              <text x="170" y="123" fill="#434343" fontSize="10" fontWeight="700" textAnchor="middle">
                PRESBITERIO
              </text>
              <circle cx="170" cy="170" r="40" fill="#434343" />
              <g fill="#fff" fontSize="12" fontWeight="700" textAnchor="middle">
                <text x="170" y="160">
                  Cristo y
                </text>
                <text x="170" y="177">
                  Su presencia
                </text>
              </g>
            </svg>
            <div>
              <div className="pillar-grid">
                {PILLARS.map((item) => (
                  <button key={item.key} type="button" className="pillar" aria-pressed={pillar === item.key} onClick={() => setPillar(item.key)}>
                    <small>{item.index}</small>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </button>
                ))}
              </div>
              <div className="sector-panel" aria-live="polite">
                <h3>{view.title}</h3>
                <p>{view.text}</p>
                <div className="path-links">
                  {view.links.map(([label, href]) =>
                    href.startsWith('http') ? (
                      <a key={label} href={href} target="_blank" rel="noopener noreferrer">
                        {label} ↗
                      </a>
                    ) : (
                      <a key={label} href={href}>
                        {label} ↗
                      </a>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="wrap section" id="comunidad" style={{ paddingTop: 0 }}>
          <div className="section-head">
            <div>
              <Eyebrow>Viví la comunidad</Eyebrow>
              <h2>Hay un lugar para vos.</h2>
            </div>
            <p>Distintas maneras de crecer, servir y compartir la vida con otros.</p>
          </div>
          <div className="grid">
            <button type="button" className="tile pray" onClick={() => open({ kind: 'info', key: 'oracion' })}>
              <span className="index">01 / PRESENCIA</span>
              <div>
                <h3>Casa de Oración</h3>
                <p>Un espacio para adorar, interceder y buscar a Jesús.</p>
              </div>
              <span className="tile-arrow">↗</span>
            </button>
            <button
              type="button"
              className="tile photo"
              style={{ ['--pic' as string]: "url('https://ttlhostoffire.com.ar/img/camp/lg/camp-116.jpg')" }}
              onClick={() => open({ kind: 'info', key: 'jovenes' })}>
              <span className="index">02 / GENERACIONES</span>
              <div>
                <h3>Host of Fire</h3>
                <p>Jóvenes que desean preparar morada para Dios.</p>
              </div>
              <span className="tile-arrow">↗</span>
            </button>
            <button type="button" className="tile serve" onClick={() => open({ kind: 'info', key: 'servir' })}>
              <span className="index">03 / COMUNIDAD</span>
              <div>
                <h3>Serví con nosotros</h3>
                <p>Poné tus dones al servicio de la casa y de las personas.</p>
              </div>
              <span className="tile-arrow">↗</span>
            </button>
          </div>
        </section>

        <section className="section events" id="agenda">
          <div className="wrap">
            <div className="section-head">
              <div>
                <Eyebrow>Agenda de la casa</Eyebrow>
                <h2>Nos encontramos.</h2>
              </div>
              <p>Explorá los próximos encuentros e inscribite ingresando a Mi TTL.</p>
            </div>
            <div className="filters" role="group" aria-label="Filtrar encuentros">
              {FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`filter${filter === option.value ? ' active' : ''}`}
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}>
                  {option.label}
                </button>
              ))}
            </div>
            <div id="eventlist">
              {events.length === 0 ? <p>No hay encuentros publicados por ahora.</p> : null}
              {events.map((event) => (
                <article key={event.id} className={`event${filter !== 'all' && filter !== event.kind ? ' hidden' : ''}`}>
                  <div className="date">
                    <strong>{Number(event.day.slice(8, 10))}</strong>
                    <small>
                      {monthShort(event.day).toUpperCase()} · {event.day.slice(0, 4)}
                    </small>
                  </div>
                  <div>
                    <h3>{event.title}</h3>
                    <p>
                      {event.time} hs · {event.place} · {EVENT_KIND_LABELS[event.kind]}
                    </p>
                    {event.description ? <p>{event.description}</p> : null}
                  </div>
                  <div className="ttl-event-actions">
                    <button type="button" className="textlink" onClick={() => open({ kind: 'event', event })}>
                      Ver detalles ↗
                    </button>
                    <Link className="btn" href={signupHref(event.id)}>
                      Inscribirme ↗
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section wrap" id="mensajes">
          <div className="section-head">
            <div>
              <Eyebrow>Para tu día a día</Eyebrow>
              <h2>Una fe que va con vos.</h2>
            </div>
            <p>Volvé a los mensajes de la casa, estés donde estés.</p>
          </div>
          <div className="media">
            <a className="media-image" href={LINKS.youtube} target="_blank" rel="noopener noreferrer" aria-label="Abrir canal oficial TTL Iglesia">
              <span className="play">▶</span>
            </a>
            <div className="media-content">
              <div className="eyebrow">TTL Iglesia · En línea</div>
              <h2>Palabras que transforman.</h2>
              <p>Enseñanzas, experiencias y tiempos de adoración para seguir creciendo en tu relación con Jesús.</p>
              <a className="btn" href={LINKS.youtube} target="_blank" rel="noopener noreferrer">
                Explorá los mensajes ↗
              </a>
              <a className="textlink" href={LINKS.training} target="_blank" rel="noopener noreferrer" style={{ marginTop: 20 }}>
                Conocé TTL Training ↗
              </a>
            </div>
          </div>
        </section>

        <section className="visit" id="visita">
          <div className="wrap visit-grid">
            <div>
              <Eyebrow>Tu primera vez</Eyebrow>
              <h2>
                Qué bueno que
                <br />
                estés acá.
              </h2>
              <p>No importa de dónde venís ni en qué momento de tu vida estés. Nos encantaría conocerte y compartir un encuentro con vos.</p>
              <div className="actions">
                <button type="button" className="btn light" onClick={() => open({ kind: 'info', key: 'conectar' })}>
                  Quiero que me contacten ↗
                </button>
                <a className="btn ghost" href={LINKS.maps} target="_blank" rel="noopener noreferrer">
                  Cómo llegar ↗
                </a>
              </div>
            </div>
            <div className="visit-info">
              <div>
                <small>01 / DÓNDE ESTAMOS</small>
                <p>
                  TTL Iglesia · Córdoba Capital, Argentina
                  <br />
                  Av. Concejal Felipe Belardinelli y colectora
                </p>
                <a className="textlink" href={LINKS.maps} target="_blank" rel="noopener noreferrer">
                  Abrir Google Maps ↗
                </a>
              </div>
              <div>
                <small>02 / CUÁNDO NOS VEMOS</small>
                <p>Experiencia TTL: primer y tercer sábado de cada mes.</p>
                <a className="textlink" href="#agenda">
                  Ver encuentros ↗
                </a>
              </div>
              <div>
                <small>03 / ESTAMOS PARA VOS</small>
                <a className="textlink" href={LINKS.official} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', marginTop: 9 }}>
                  Canales oficiales ↗
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="section wrap">
          <div className="faq">
            <Eyebrow>Antes de venir</Eyebrow>
            <h2>Preguntas frecuentes.</h2>
            <details>
              <summary>¿Cómo puedo conocer TTL Iglesia?</summary>
              <p>
                Podés acercarte a una Experiencia TTL o completar el formulario oficial de bienvenida para que el equipo pueda ponerse en contacto con
                vos. Consultá la agenda vigente.
              </p>
            </details>
            <details>
              <summary>¿Dónde encuentro los horarios actualizados?</summary>
              <p>
                Los horarios de Casa de Oración y Aposento Alto están publicados en los canales oficiales de TTL Iglesia. También podés acceder desde la
                agenda de esta página.
              </p>
            </details>
            <details>
              <summary>¿Cómo puedo participar del voluntariado?</summary>
              <p>Desde la sección Comunidad podés acceder al formulario oficial para manifestar tu interés en servir.</p>
            </details>
            <details>
              <summary>¿Puedo seguir los mensajes desde otra ciudad?</summary>
              <p>Sí. En la sección Mensajes encontrarás el canal de YouTube de TTL Iglesia con enseñanzas y experiencias de la casa.</p>
            </details>
            <details>
              <summary>¿Qué es Mi TTL?</summary>
              <p>
                Es el espacio privado de la casa: con tu cuenta podés inscribirte a encuentros, ver los mensajes, guardar favoritos y enviar peticiones de
                oración de forma privada.
              </p>
            </details>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <div className="foot-grid">
            <div>
              <a className="logo" href="#inicio" aria-label="TTL Iglesia inicio">
                <Brandmark />
              </a>
              <p>Jesús en el centro de todo.</p>
            </div>
            <div>
              <b>La casa</b>
              <a href="#nosotros">Quiénes somos</a>
              <a href="#agenda">Encuentros</a>
              <a href="#comunidad">Comunidad</a>
              <a href="#visita">Visitanos</a>
              <Link href={portalHref}>Mi TTL</Link>
            </div>
            <div>
              <b>Conectá</b>
              <a href={LINKS.official} target="_blank" rel="noopener noreferrer">
                Redes y enlaces oficiales ↗
              </a>
              <a href={LINKS.youtube} target="_blank" rel="noopener noreferrer">
                YouTube ↗
              </a>
              <a href={LINKS.training} target="_blank" rel="noopener noreferrer">
                TTL Training ↗
              </a>
              <a href={LINKS.official} target="_blank" rel="noopener noreferrer">
                Donaciones ↗
              </a>
            </div>
          </div>
          <div className="bottom">
            <span>TTL Iglesia Córdoba</span>
            <span>
              Fotografías: <a href={LINKS.youth} target="_blank" rel="noopener noreferrer">Host of Fire</a>
            </span>
          </div>
        </div>
      </footer>

      {/* Panel lateral derecho de la maqueta (información de la casa y detalle de encuentros). */}
      <div
        className={`modal${panel ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-hidden={!panel}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}>
        <div className="modal-panel">
          <button ref={closeRef} type="button" className="close" aria-label="Cerrar" onClick={close}>
            ×
          </button>
          <Eyebrow>TTL Iglesia · Córdoba</Eyebrow>
          {panel?.kind === 'info' ? (
            <div>
              <h2 id="modal-title">{INFO[panel.key].title}</h2>
              <p>{INFO[panel.key].text}</p>
              <div className="actions">
                <a className="btn" href={INFO[panel.key].url} target="_blank" rel="noopener noreferrer">
                  {INFO[panel.key].action} ↗
                </a>
                <button type="button" className="btn outline" onClick={close}>
                  Volver
                </button>
              </div>
            </div>
          ) : null}
          {panel?.kind === 'event' ? (
            <div>
              <h2 id="modal-title">{panel.event.title}</h2>
              <div className="ttl-detail-status">
                <span className="pt-status neutral">{EVENT_KIND_LABELS[panel.event.kind]}</span>
                <span className="pt-status">{panel.event.remaining === 0 ? 'Cupo completo' : `${panel.event.remaining} lugares disponibles`}</span>
              </div>
              <dl className="ttl-event-detail">
                <dt>Fecha</dt>
                <dd className="first-letter:uppercase">{longDayTitle(panel.event.day)}</dd>
                <dt>Horario</dt>
                <dd>{panel.event.time} hs (Córdoba)</dd>
                <dt>Lugar</dt>
                <dd>{panel.event.place}</dd>
                {panel.event.description ? (
                  <>
                    <dt>Descripción</dt>
                    <dd>{panel.event.description}</dd>
                  </>
                ) : null}
                <dt>Cupo</dt>
                <dd>{panel.event.capacity} personas</dd>
              </dl>
              <div className="actions">
                <Link className="btn" href={signupHref(panel.event.id)}>
                  {loggedIn ? 'Ver e inscribirme ↗' : 'Ingresar e inscribirme ↗'}
                </Link>
                <button type="button" className="btn outline" onClick={close}>
                  Volver
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
