import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { FavoriteButton } from '@/components/client/favorite-button';
import { SermonSearch } from '@/components/client/sermon-search';
import { Badge, ChipLink, EmptyState, Muted, PageTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { favoriteIds, listNews, listSermons } from '@/server/content';
import { getCurrentUser } from '@/server/session';

export const metadata: Metadata = { title: 'Contenido' };

type Search = { tab?: string; q?: string; tag?: string };

export default async function ContenidoPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tab, q, tag } = await searchParams;
  const isNews = tab === 'noticias';

  return (
    <div className="space-y-4">
      <PageTitle>Contenido</PageTitle>
      <nav aria-label="Secciones" className="flex gap-2">
        <ChipLink href="/contenido" selected={!isNews}>
          Prédicas
        </ChipLink>
        <ChipLink href="/contenido?tab=noticias" selected={isNews}>
          Noticias
        </ChipLink>
      </nav>
      {isNews ? <NewsList /> : <SermonList q={q?.slice(0, 100)} tag={tag?.slice(0, 60)} />}
    </div>
  );
}

async function SermonList({ q, tag }: { q?: string; tag?: string }) {
  const user = await getCurrentUser();
  const [sermons, favorites] = await Promise.all([
    listSermons(null, { q: q || undefined, tag: tag || undefined, limit: 50 }),
    user ? favoriteIds(user.id) : Promise.resolve(new Set<string>()),
  ]);

  return (
    <div className="space-y-3">
      <Suspense>
        <SermonSearch />
      </Suspense>
      {tag ? (
        <p className="text-sm">
          Tema: <Badge>{tag}</Badge>{' '}
          <Link href="/contenido" className="ml-1 text-primary underline">
            quitar filtro
          </Link>
        </p>
      ) : null}
      {sermons.length === 0 ? (
        <EmptyState title="Sin resultados" text="Probá con otra palabra." />
      ) : (
        <ul className="space-y-3">
          {sermons.map((sermon) => (
            <li key={sermon.id} className="relative rounded-card border border-border bg-surface transition hover:border-primary/40">
              <Link href={`/contenido/predicas/${sermon.id}`} className="block space-y-2 p-4 pr-16">
                {sermon.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniaturas de plataformas externas (YouTube, etc.)
                  <img src={sermon.thumbnailUrl} alt="" className="aspect-video w-full rounded-lg object-cover" loading="lazy" />
                ) : null}
                <p className="font-semibold">{sermon.title}</p>
                <Muted>
                  {sermon.series} · {sermon.speaker} · {formatDate(sermon.date)}
                </Muted>
              </Link>
              <div className="absolute right-2 top-2">
                <FavoriteButton sermonId={sermon.id} initial={favorites.has(sermon.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

async function NewsList() {
  const news = await listNews(null, { limit: 50 });
  if (news.length === 0) return <EmptyState title="Sin novedades por ahora" />;
  return (
    <ul className="space-y-3">
      {news.map((post) => (
        <li key={post.id} className="space-y-2 rounded-card border border-border bg-surface p-4">
          <h2 className="font-semibold">{post.title}</h2>
          <Muted>{formatDate(post.publishedAt ?? post.createdAt)}</Muted>
          <p className="whitespace-pre-line leading-relaxed">{post.body}</p>
        </li>
      ))}
    </ul>
  );
}
