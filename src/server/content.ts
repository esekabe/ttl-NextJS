import type { Prisma } from '@/generated/prisma/client';

import { recordAudit } from './audit';
import { hasRole, type AuthUser } from './auth';
import { prisma } from './db';
import { BadRequest, NotFound } from './errors';
import { ContentStatus, joinTags, NotificationTopic, RoleName, splitTags } from './enums';
import { broadcast } from './notifications';
import {
  pageOf,
  type CreateSermonInput,
  type ListSermonsQuery,
  type PaginationQuery,
  type UpdateSermonInput,
} from './validation';

const canEdit = (actor: AuthUser | null | undefined) => hasRole(actor, RoleName.EDITOR, RoleName.ADMIN);

// ============ Prédicas ============

const sermonSelect = {
  id: true,
  title: true,
  series: true,
  speaker: true,
  date: true,
  summary: true,
  tags: true,
  videoUrl: true,
  thumbnailUrl: true,
  status: true,
  publishedAt: true,
} satisfies Prisma.SermonSelect;

type SermonRow = Prisma.SermonGetPayload<{ select: typeof sermonSelect }>;

// Las etiquetas se guardan como texto y se devuelven como lista.
function presentSermon(row: SermonRow) {
  return { ...row, tags: splitTags(row.tags) };
}

export type SermonView = ReturnType<typeof presentSermon>;

export async function listSermons(actor: AuthUser | null, query: ListSermonsQuery) {
  const status = canEdit(actor) && query.status ? query.status : ContentStatus.PUBLISHED;
  const where: Prisma.SermonWhereInput = { status };
  if (query.tag) where.tags = { contains: `,${query.tag},` };
  if (query.series) where.series = { contains: query.series };
  if (query.speaker) where.speaker = { contains: query.speaker };
  if (query.q) {
    where.OR = [{ title: { contains: query.q } }, { speaker: { contains: query.q } }, { series: { contains: query.q } }];
  }
  const rows = await prisma.sermon.findMany({ where, orderBy: { date: 'desc' }, select: sermonSelect, ...pageOf(query) });
  return rows.map(presentSermon);
}

export async function getSermon(actor: AuthUser | null, id: string) {
  const sermon = await prisma.sermon.findUnique({ where: { id }, select: sermonSelect });
  if (!sermon || (sermon.status !== ContentStatus.PUBLISHED && !canEdit(actor))) {
    throw NotFound('La prédica no existe.');
  }
  return presentSermon(sermon);
}

export async function createSermon(actor: AuthUser, input: CreateSermonInput) {
  const sermon = await prisma.sermon.create({
    data: { ...input, date: new Date(input.date.slice(0, 10)), tags: joinTags(input.tags) },
    select: sermonSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'sermon.create', entity: 'sermon', entityId: sermon.id });
  return presentSermon(sermon);
}

export async function updateSermon(actor: AuthUser, id: string, input: UpdateSermonInput) {
  await sermonExists(id);
  const { date, tags, ...rest } = input;
  const sermon = await prisma.sermon.update({
    where: { id },
    data: {
      ...rest,
      ...(date ? { date: new Date(date.slice(0, 10)) } : {}),
      ...(tags ? { tags: joinTags(tags) } : {}),
    },
    select: sermonSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'sermon.update', entity: 'sermon', entityId: id });
  return presentSermon(sermon);
}

export async function publishSermon(actor: AuthUser, id: string, notify?: boolean) {
  await sermonExists(id);
  const sermon = await prisma.sermon.update({
    where: { id },
    data: { status: ContentStatus.PUBLISHED, publishedAt: new Date() },
    select: sermonSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'sermon.publish', entity: 'sermon', entityId: id });
  if (notify) {
    await broadcast(actor.id, { topic: NotificationTopic.SERMONS, title: 'Nueva prédica disponible', body: sermon.title });
  }
  return presentSermon(sermon);
}

export async function unpublishSermon(actor: AuthUser, id: string) {
  await sermonExists(id);
  const sermon = await prisma.sermon.update({
    where: { id },
    data: { status: ContentStatus.DRAFT },
    select: sermonSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'sermon.unpublish', entity: 'sermon', entityId: id });
  return presentSermon(sermon);
}

export async function addFavorite(userId: string, sermonId: string) {
  const published = await prisma.sermon.count({ where: { id: sermonId, status: ContentStatus.PUBLISHED } });
  if (published === 0) throw NotFound('La prédica no existe.');
  await prisma.favorite.upsert({
    where: { userId_sermonId: { userId, sermonId } },
    create: { userId, sermonId },
    update: {},
  });
  return { sermonId, favorite: true };
}

export async function removeFavorite(userId: string, sermonId: string) {
  await prisma.favorite.deleteMany({ where: { userId, sermonId } });
  return { sermonId, favorite: false };
}

async function sermonExists(id: string): Promise<void> {
  if ((await prisma.sermon.count({ where: { id } })) === 0) throw NotFound('La prédica no existe.');
}

// ============ Noticias ============

const newsSelect = {
  id: true,
  title: true,
  body: true,
  status: true,
  publishedAt: true,
  createdAt: true,
} satisfies Prisma.NewsPostSelect;

export async function listNews(actor: AuthUser | null, query: PaginationQuery) {
  return prisma.newsPost.findMany({
    where: canEdit(actor) ? {} : { status: ContentStatus.PUBLISHED },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    select: newsSelect,
    ...pageOf(query),
  });
}

export async function getNews(actor: AuthUser | null, id: string) {
  const post = await prisma.newsPost.findUnique({ where: { id }, select: newsSelect });
  if (!post || (post.status !== ContentStatus.PUBLISHED && !canEdit(actor))) throw NotFound('La noticia no existe.');
  return post;
}

export async function createNews(actor: AuthUser, input: { title: string; body: string }) {
  const post = await prisma.newsPost.create({ data: input, select: newsSelect });
  await recordAudit({ actorId: actor.id, action: 'news.create', entity: 'news', entityId: post.id });
  return post;
}

export async function updateNews(actor: AuthUser, id: string, input: { title?: string; body?: string }) {
  await newsExists(id);
  const post = await prisma.newsPost.update({ where: { id }, data: input, select: newsSelect });
  await recordAudit({ actorId: actor.id, action: 'news.update', entity: 'news', entityId: id });
  return post;
}

export async function publishNews(actor: AuthUser, id: string, notify?: boolean) {
  await newsExists(id);
  const post = await prisma.newsPost.update({
    where: { id },
    data: { status: ContentStatus.PUBLISHED, publishedAt: new Date() },
    select: newsSelect,
  });
  await recordAudit({ actorId: actor.id, action: 'news.publish', entity: 'news', entityId: id });
  if (notify) await broadcast(actor.id, { topic: NotificationTopic.NEWS, title: 'Nueva noticia', body: post.title });
  return post;
}

export async function unpublishNews(actor: AuthUser, id: string) {
  await newsExists(id);
  const post = await prisma.newsPost.update({ where: { id }, data: { status: ContentStatus.DRAFT }, select: newsSelect });
  await recordAudit({ actorId: actor.id, action: 'news.unpublish', entity: 'news', entityId: id });
  return post;
}

async function newsExists(id: string): Promise<void> {
  if ((await prisma.newsPost.count({ where: { id } })) === 0) throw NotFound('La noticia no existe.');
}

// ============ Transmisión en vivo ============

const LIVE_KEY = 'live_stream';

export type LiveState = { isLive: boolean; title: string | null; url: string | null };

const OFF: LiveState = { isLive: false, title: null, url: null };

export async function getLive(): Promise<LiveState> {
  const setting = await prisma.setting.findUnique({ where: { key: LIVE_KEY } });
  if (!setting) return OFF;
  return { ...OFF, ...(setting.value as Partial<LiveState>) };
}

export async function setLive(actor: AuthUser, input: { isLive: boolean; title?: string; url?: string }): Promise<LiveState> {
  if (input.isLive && !input.url) throw BadRequest('Para activar la transmisión necesitás indicar el enlace.');
  const state: LiveState = { isLive: input.isLive, title: input.title || null, url: input.url ?? null };
  await prisma.setting.upsert({
    where: { key: LIVE_KEY },
    create: { key: LIVE_KEY, value: state },
    update: { value: state },
  });
  await recordAudit({
    actorId: actor.id,
    action: 'live.update',
    entity: 'setting',
    entityId: LIVE_KEY,
    metadata: { isLive: state.isLive },
  });
  return state;
}

export async function favoriteIds(userId: string): Promise<Set<string>> {
  const rows = await prisma.favorite.findMany({ where: { userId }, select: { sermonId: true } });
  return new Set(rows.map((row) => row.sermonId));
}
