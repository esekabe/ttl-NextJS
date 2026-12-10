import type { Metadata } from 'next';

import { BroadcastForm } from '@/components/admin/misc';
import { Card, EmptyState, Forbidden, Muted, PageTitle, SectionTitle } from '@/components/ui';
import { formatDateTime } from '@/lib/dates';
import { RoleName } from '@/server/enums';
import { history } from '@/server/notifications';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Notificaciones' };

const TOPIC_LABELS: Record<string, string> = { EVENTS: 'Actividades', SERMONS: 'Prédicas', NEWS: 'Noticias', PRAYER: 'Oración' };

export default async function NotificacionesAdmin() {
  const { allowed } = await requireRole('/admin/notificaciones', [RoleName.EDITOR, RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const sent = await history({ limit: 50 });
  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión" subtitle="Sólo llegan a quienes activaron ese tipo de aviso. Las de oración son individuales y no se difunden desde aquí.">
        Notificaciones
      </PageTitle>
      <BroadcastForm />
      <SectionTitle>Envíos recientes</SectionTitle>
      {sent.length === 0 ? (
        <EmptyState title="Todavía no se enviaron notificaciones" />
      ) : (
        <ul className="space-y-3">
          {sent.map((item) => (
            <li key={item.id}>
              <Card>
                <p className="font-semibold">{item.title}</p>
                <Muted>
                  {TOPIC_LABELS[item.topic] ?? item.topic} · {formatDateTime(item.createdAt)}
                </Muted>
                <Muted>
                  Destinatarios: {item.recipients} · Entregadas: {item.delivered}
                </Muted>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
