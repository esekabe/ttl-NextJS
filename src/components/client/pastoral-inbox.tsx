'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Badge, Button, Card, EmptyState, Field, Muted, Notice } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/dates';
import { PRAYER_STATUS_LABELS, type PrayerStatus } from '@/lib/types';

type Item = {
  id: string;
  text: string;
  status: PrayerStatus;
  contactRequested: boolean;
  createdAt: string;
  contact: { name: string; email: string; phone: string | null } | null;
};

export function PastoralInbox({ items }: { items: Item[] }) {
  if (items.length === 0) return <EmptyState title="No tenés peticiones asignadas" text="Cuando un administrador te asigne una, va a aparecer acá." />;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id}>
          <InboxItem item={item} />
        </li>
      ))}
    </ul>
  );
}

function InboxItem({ item }: { item: Item }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = async (status: 'EN_SEGUIMIENTO' | 'CERRADA') => {
    if (status === 'CERRADA' && !window.confirm('¿Cerrar esta petición? Ya no se podrá modificar.')) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/prayer/requests/${item.id}/status`, { method: 'PATCH', body: { status, ...(note.trim() ? { note: note.trim() } : {}) } });
      setNote('');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <Badge tone={item.status === 'EN_SEGUIMIENTO' ? 'warning' : 'neutral'}>{PRAYER_STATUS_LABELS[item.status]}</Badge>
        <Muted>Recibida el {formatDate(item.createdAt)}</Muted>
      </div>
      <p className="whitespace-pre-line leading-relaxed">{item.text}</p>
      {item.contact ? (
        <div className="rounded-lg bg-primary-light p-3 text-sm">
          <p className="font-semibold">Pidió contacto</p>
          <p>{item.contact.name}</p>
          <p>
            <a className="text-primary underline" href={`mailto:${item.contact.email}`}>
              {item.contact.email}
            </a>
          </p>
          {item.contact.phone ? <p>{item.contact.phone}</p> : null}
        </div>
      ) : (
        <Muted>No pidió que lo contacten.</Muted>
      )}
      <Field label="Nota de seguimiento (opcional, no la ve el solicitante)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} id={`note-${item.id}`} />
      {error ? <Notice kind="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        {item.status !== 'EN_SEGUIMIENTO' ? (
          <Button variant="secondary" loading={busy} onClick={() => update('EN_SEGUIMIENTO')}>
            Marcar en seguimiento
          </Button>
        ) : null}
        <Button loading={busy} onClick={() => update('CERRADA')}>
          Cerrar petición
        </Button>
      </div>
    </Card>
  );
}
