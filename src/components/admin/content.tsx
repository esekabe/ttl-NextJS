'use client';

import { useState } from 'react';

import { Badge, Button, ButtonLink, Card, EmptyState, Field, Muted, Notice, SectionTitle, Switch } from '@/components/ui';
import { api } from '@/lib/api-client';

import { useAction } from './use-action';

type Item = { id: string; title: string; status: 'DRAFT' | 'PUBLISHED'; meta?: string };

export function ContentLists({ sermons, news }: { sermons: Item[]; news: Item[] }) {
  const { busy, notice, run } = useAction();
  const [notify, setNotify] = useState(false);

  const toggle = (kind: 'sermons' | 'news', item: Item) => {
    const publish = item.status !== 'PUBLISHED';
    if (publish && !window.confirm(`"${item.title}" será visible en la app. ¿Publicar?`)) return;
    void run(
      () => api(`/${kind}/${item.id}/${publish ? 'publish' : 'unpublish'}`, { method: 'POST', body: publish ? { notify } : undefined }),
      publish ? 'Publicado.' : 'Despublicado.',
    );
  };

  const list = (kind: 'sermons' | 'news', items: Item[], path: string, empty: string) =>
    items.length === 0 ? (
      <EmptyState title={empty} />
    ) : (
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Card>
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{item.title}</p>
                <Badge tone={item.status === 'PUBLISHED' ? 'success' : 'warning'}>{item.status === 'PUBLISHED' ? 'Publicada' : 'Borrador'}</Badge>
              </div>
              {item.meta ? <Muted>{item.meta}</Muted> : null}
              <div className="flex flex-wrap gap-2">
                <ButtonLink href={`/admin/contenidos/${path}/${item.id}`} variant="secondary">
                  Editar
                </ButtonLink>
                <Button variant={item.status === 'PUBLISHED' ? 'danger' : 'primary'} disabled={busy} onClick={() => toggle(kind, item)}>
                  {item.status === 'PUBLISHED' ? 'Despublicar' : 'Publicar'}
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/admin/contenidos/predicas/nueva">Nueva prédica</ButtonLink>
        <ButtonLink href="/admin/contenidos/noticias/nueva" variant="secondary">
          Nueva noticia
        </ButtonLink>
      </div>
      <Card>
        <Switch label="Avisar al publicar" description="Envía una notificación sólo a quienes aceptaron ese tipo de aviso." checked={notify} onChange={setNotify} />
      </Card>
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <SectionTitle>Prédicas</SectionTitle>
      {list('sermons', sermons, 'predicas', 'Todavía no hay prédicas')}
      <SectionTitle>Noticias</SectionTitle>
      {list('news', news, 'noticias', 'Todavía no hay noticias')}
    </div>
  );
}

type SermonForm = { title: string; series: string; speaker: string; date: string; summary: string; tags: string; videoUrl: string; thumbnailUrl: string };
type NewsForm = { title: string; body: string };

export function SermonEditor({ id, initial }: { id: string | null; initial: SermonForm }) {
  const { busy, notice, run, router } = useAction();
  const [form, setForm] = useState(initial);
  const set = (key: keyof SermonForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const thumbnail = form.thumbnailUrl.trim();
    const body = {
      title: form.title.trim(),
      series: form.series.trim(),
      speaker: form.speaker.trim(),
      date: form.date.trim(),
      summary: form.summary.trim(),
      videoUrl: form.videoUrl.trim(),
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      ...(thumbnail ? { thumbnailUrl: thumbnail } : {}),
    };
    const ok = await run(() => api(id ? `/sermons/${id}` : '/sermons', { method: id ? 'PATCH' : 'POST', body }));
    if (ok) router.push('/admin/contenidos');
  };

  return (
    <form onSubmit={save} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <Field label="Título" value={form.title} onChange={set('title')} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Serie" value={form.series} onChange={set('series')} required />
        <Field label="Predicador" value={form.speaker} onChange={set('speaker')} required />
      </div>
      <Field label="Fecha" type="date" value={form.date} onChange={set('date')} required />
      <Field label="Resumen" multiline value={form.summary} onChange={set('summary')} maxLength={1000} />
      <Field label="Etiquetas (separadas por coma)" value={form.tags} onChange={set('tags')} placeholder="oración, familia" />
      <Field label="Enlace del video (https)" type="url" value={form.videoUrl} onChange={set('videoUrl')} placeholder="https://www.youtube.com/watch?v=..." required />
      <Field label="Miniatura (https, opcional)" type="url" value={form.thumbnailUrl} onChange={set('thumbnailUrl')} />
      <Muted>Los cambios se guardan sin cambiar si la prédica está publicada o en borrador.</Muted>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          {id ? 'Guardar cambios' : 'Guardar borrador'}
        </Button>
        <ButtonLink href="/admin/contenidos" variant="ghost">
          Cancelar
        </ButtonLink>
      </div>
    </form>
  );
}

export function NewsEditor({ id, initial }: { id: string | null; initial: NewsForm }) {
  const { busy, notice, run, router } = useAction();
  const [form, setForm] = useState(initial);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = { title: form.title.trim(), body: form.body.trim() };
    const ok = await run(() => api(id ? `/news/${id}` : '/news', { method: id ? 'PATCH' : 'POST', body }));
    if (ok) router.push('/admin/contenidos');
  };
  return (
    <form onSubmit={save} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <Field label="Título" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
      <Field label="Texto" multiline value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} maxLength={5000} required />
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          {id ? 'Guardar cambios' : 'Guardar borrador'}
        </Button>
        <ButtonLink href="/admin/contenidos" variant="ghost">
          Cancelar
        </ButtonLink>
      </div>
    </form>
  );
}
