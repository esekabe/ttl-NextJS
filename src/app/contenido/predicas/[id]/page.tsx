import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { FavoriteButton } from '@/components/client/favorite-button';
import { ShareButton } from '@/components/client/share-button';
import { Icon } from '@/components/icons';
import { Badge, Muted } from '@/components/ui';
import { formatLongDate } from '@/lib/dates';
import { favoriteIds, getSermon } from '@/server/content';
import { HttpError } from '@/server/errors';
import { getCurrentUser } from '@/server/session';
import { parseUuid } from '@/server/validation';

async function load(id: string) {
  try {
    return await getSermon(null, parseUuid(id));
  } catch (error) {
    if (error instanceof HttpError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const sermon = await load((await params).id);
  return { title: sermon.title, description: sermon.summary.slice(0, 160) };
}

export default async function SermonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [sermon, user] = await Promise.all([load(id), getCurrentUser()]);
  const favorite = user ? (await favoriteIds(user.id)).has(sermon.id) : false;

  return (
    <article className="space-y-4">
      <Link href="/contenido" className="flex w-fit items-center gap-1 text-sm font-medium text-primary">
        <Icon name="back" width={16} height={16} /> Prédicas
      </Link>
      {sermon.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- miniaturas de plataformas externas
        <img src={sermon.thumbnailUrl} alt={sermon.title} className="aspect-video w-full rounded-card object-cover" />
      ) : null}
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">{sermon.series}</p>
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold">{sermon.title}</h1>
        <FavoriteButton sermonId={sermon.id} initial={favorite} size={28} />
      </div>
      <Muted>
        {sermon.speaker} · {formatLongDate(sermon.date)}
      </Muted>
      {sermon.tags.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {sermon.tags.map((tag) => (
            <Link key={tag} href={`/contenido?tag=${encodeURIComponent(tag)}`}>
              <Badge>{tag}</Badge>
            </Link>
          ))}
        </div>
      ) : null}
      <p className="whitespace-pre-line leading-relaxed">{sermon.summary}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={sermon.videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-card bg-primary px-4 font-semibold text-white hover:bg-primary/90">
          <Icon name="play" filled width={18} height={18} /> Ver prédica
        </a>
        <ShareButton title={sermon.title} text={`${sermon.title} · ${sermon.speaker}`} url={`/contenido/predicas/${sermon.id}`} />
      </div>
    </article>
  );
}
