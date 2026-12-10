import type { Metadata } from 'next';

import { ContentLists } from '@/components/admin/content';
import { Forbidden, PageTitle } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import { listNews, listSermons } from '@/server/content';
import { RoleName } from '@/server/enums';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Contenidos' };

export default async function ContenidosAdmin() {
  const { user, allowed } = await requireRole('/admin/contenidos', [RoleName.EDITOR, RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const [published, drafts, news] = await Promise.all([
    listSermons(user, { status: 'PUBLISHED', limit: 100 }),
    listSermons(user, { status: 'DRAFT', limit: 100 }),
    listNews(user, { limit: 100 }),
  ]);
  const sermons = [...drafts, ...published]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((s) => ({ id: s.id, title: s.title, status: s.status as 'DRAFT' | 'PUBLISHED', meta: `${s.series} · ${s.speaker} · ${formatDate(s.date)}` }));
  const posts = news.map((n) => ({
    id: n.id,
    title: n.title,
    status: n.status as 'DRAFT' | 'PUBLISHED',
    meta: n.publishedAt ? `Publicada el ${formatDate(n.publishedAt)}` : `Creada el ${formatDate(n.createdAt)}`,
  }));
  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión">Comunicaciones y contenido</PageTitle>
      <ContentLists sermons={sermons} news={posts} />
    </div>
  );
}
