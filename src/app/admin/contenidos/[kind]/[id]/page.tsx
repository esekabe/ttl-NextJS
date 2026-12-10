import { notFound } from 'next/navigation';

import { NewsEditor, SermonEditor } from '@/components/admin/content';
import { BackLink, Forbidden, PageTitle } from '@/components/ui';
import { isoDay } from '@/lib/dates';
import type { AuthUser } from '@/server/auth';
import { getNews, getSermon } from '@/server/content';
import { RoleName } from '@/server/enums';
import { HttpError } from '@/server/errors';
import { requireRole } from '@/server/session';
import { parseUuid } from '@/server/validation';

async function orNotFound<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof HttpError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}

const loadSermon = (user: AuthUser, id: string) => orNotFound(() => getSermon(user, parseUuid(id)));
const loadNews = (user: AuthUser, id: string) => orNotFound(() => getNews(user, parseUuid(id)));

// Crear (id = "nueva") o editar una prédica o una noticia.
export default async function EditarContenido({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (kind !== 'predicas' && kind !== 'noticias') notFound();
  const { user, allowed } = await requireRole(`/admin/contenidos/${kind}/${id}`, [RoleName.EDITOR, RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const isNew = id === 'nueva';

  if (kind === 'predicas') {
    const s = isNew ? null : await loadSermon(user, id);
    return (
      <div className="space-y-4">
        <BackLink href="/admin/contenidos">Contenidos</BackLink>
        <PageTitle overline="Gestión">{isNew ? 'Nueva prédica' : 'Editar prédica'}</PageTitle>
        <SermonEditor
          id={s?.id ?? null}
          initial={{
            title: s?.title ?? '',
            series: s?.series ?? '',
            speaker: s?.speaker ?? '',
            date: s ? isoDay(s.date) : '',
            summary: s?.summary ?? '',
            tags: s?.tags.join(', ') ?? '',
            videoUrl: s?.videoUrl ?? '',
            thumbnailUrl: s?.thumbnailUrl ?? '',
          }}
        />
      </div>
    );
  }

  const n = isNew ? null : await loadNews(user, id);
  return (
    <div className="space-y-4">
      <BackLink href="/admin/contenidos">Contenidos</BackLink>
      <PageTitle overline="Gestión">{isNew ? 'Nueva noticia' : 'Editar noticia'}</PageTitle>
      <NewsEditor id={n?.id ?? null} initial={{ title: n?.title ?? '', body: n?.body ?? '' }} />
    </div>
  );
}
