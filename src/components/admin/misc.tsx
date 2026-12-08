'use client';

import { useState } from 'react';

import { Badge, Button, Card, EmptyState, Field, Muted, Notice, Select, Switch } from '@/components/ui';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/dates';
import { PRAYER_STATUS_LABELS, ROLE_LABELS, type PrayerStatus, type Role } from '@/lib/types';

import { useAction } from './use-action';

// ---- Transmisión en vivo ----

export function LiveForm({ initial }: { initial: { isLive: boolean; title: string | null; url: string | null } }) {
  const { busy, notice, run } = useAction();
  const [isLive, setIsLive] = useState(initial.isLive);
  const [title, setTitle] = useState(initial.title ?? '');
  const [url, setUrl] = useState(initial.url ?? '');
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const body = { isLive, ...(title.trim() ? { title: title.trim() } : {}), ...(url.trim() ? { url: url.trim() } : {}) };
    void run(() => api('/live', { method: 'PUT', body }), isLive ? 'Transmisión activada.' : 'Transmisión desactivada.');
  };
  return (
    <form onSubmit={save} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <Card>
        <Switch label="Transmisión activa" description='Muestra el aviso "EN VIVO" en el inicio.' checked={isLive} onChange={setIsLive} />
      </Card>
      <Field label="Título del aviso" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Reunión general" maxLength={120} />
      <Field label="Enlace de la transmisión (https)" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/live/..." />
      <Button type="submit" loading={busy}>
        Guardar
      </Button>
    </form>
  );
}

// ---- Notificaciones ----

const TOPICS = [
  { value: 'EVENTS', label: 'Actividades' },
  { value: 'SERMONS', label: 'Nuevas prédicas' },
  { value: 'NEWS', label: 'Noticias' },
];

export function BroadcastForm() {
  const { busy, notice, setNotice, run } = useAction();
  const [topic, setTopic] = useState('EVENTS');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    let result: { recipients: number; delivered: number } | null = null;
    const ok = await run(async () => {
      result = await api('/notifications/broadcast', { method: 'POST', body: { topic, title: title.trim(), body: body.trim() } });
    });
    if (ok && result) {
      const { recipients, delivered } = result;
      setNotice({ kind: 'ok', text: `Enviada a ${recipients} dispositivo(s). Entregadas: ${delivered}.` });
      setTitle('');
      setBody('');
    }
  };
  return (
    <form onSubmit={send} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <Select label="Tipo de aviso" value={topic} onChange={(e) => setTopic(e.target.value)} options={TOPICS} />
      <Field label="Título (3 a 80 caracteres)" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} required />
      <Field label="Mensaje (3 a 240 caracteres)" multiline value={body} onChange={(e) => setBody(e.target.value)} maxLength={240} required />
      <Button type="submit" loading={busy}>
        Enviar notificación
      </Button>
    </form>
  );
}

// ---- Oración (administrador: asigna sin leer el texto) ----

type PrayerAdmin = { id: string; status: PrayerStatus; contactRequested: boolean; createdAt: string; assignee: { id: string; name: string } | null };

export function PrayerAssignments({ requests, pastorals }: { requests: PrayerAdmin[]; pastorals: { id: string; name: string }[] }) {
  const { busy, notice, run } = useAction();
  if (requests.length === 0) return <EmptyState title="No hay peticiones con este filtro" />;
  return (
    <div className="space-y-3">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <ul className="space-y-3">
        {requests.map((request) => (
          <li key={request.id}>
            <Card>
              <div className="flex items-center justify-between gap-2">
                <Badge tone={request.status === 'CERRADA' ? 'success' : request.status === 'RECIBIDA' ? 'warning' : 'neutral'}>
                  {PRAYER_STATUS_LABELS[request.status]}
                </Badge>
                <Muted>{formatDate(request.createdAt)}</Muted>
              </div>
              <Muted>
                {request.contactRequested ? 'Pide contacto' : 'Sin pedido de contacto'} · Responsable: {request.assignee?.name ?? 'sin asignar'}
              </Muted>
              {request.status !== 'CERRADA' ? (
                <Select
                  label="Asignar a"
                  id={`assign-${request.id}`}
                  value=""
                  disabled={busy || pastorals.length === 0}
                  onChange={(e) => {
                    const pastoralUserId = e.target.value;
                    if (pastoralUserId) void run(() => api(`/prayer/requests/${request.id}/assign`, { method: 'POST', body: { pastoralUserId } }), 'Petición asignada al equipo pastoral.');
                  }}
                  options={[{ value: '', label: pastorals.length ? 'Elegir…' : 'No hay personas con rol pastoral' }, ...pastorals.map((p) => ({ value: p.id, label: p.name }))]}
                />
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PrayerSlotForm() {
  const { busy, notice, run } = useAction();
  const empty = { day: '', time: '', title: '', place: '' };
  const [form, setForm] = useState(empty);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const ok = await run(
      () => api('/prayer/slots', { method: 'POST', body: { day: form.day.trim(), time: form.time, title: form.title.trim(), place: form.place.trim() } }),
      'Horario publicado.',
    );
    if (ok) setForm(empty);
  };
  return (
    <form onSubmit={save} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Día" value={form.day} onChange={(e) => setForm((p) => ({ ...p, day: e.target.value }))} placeholder="Miércoles" required />
        <Field label="Hora" type="time" value={form.time} onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))} required />
        <Field label="Título" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} required />
        <Field label="Lugar" value={form.place} onChange={(e) => setForm((p) => ({ ...p, place: e.target.value }))} required />
      </div>
      <Button type="submit" loading={busy}>
        Publicar horario
      </Button>
    </form>
  );
}

// ---- Personas ----

const ALL_ROLES: Role[] = ['USUARIO', 'MIEMBRO', 'LIDER', 'PASTORAL', 'EDITOR', 'ADMIN'];

type Person = { id: string; name: string; email: string; isActive: boolean; roles: Role[] };

export function PeopleList({ people, currentUserId }: { people: Person[]; currentUserId: string }) {
  const { busy, notice, setNotice, run } = useAction();
  if (people.length === 0) return <EmptyState title="No encontramos personas con esos criterios" />;

  const toggleRole = (person: Person, role: Role) => {
    const next = person.roles.includes(role) ? person.roles.filter((r) => r !== role) : [...person.roles, role];
    if (next.length === 0) {
      setNotice({ kind: 'error', text: 'Cada persona necesita al menos un rol.' });
      return;
    }
    void run(() => api(`/admin/users/${person.id}/roles`, { method: 'PUT', body: { roles: next } }), `Roles de ${person.name} actualizados.`);
  };

  const toggleStatus = (person: Person) => {
    const disable = person.isActive;
    if (person.id === currentUserId && disable) {
      setNotice({ kind: 'error', text: 'No podés desactivar tu propia cuenta.' });
      return;
    }
    const message = disable ? `${person.name} no podrá ingresar y se cerrarán sus sesiones. ¿Desactivar?` : `${person.name} podrá volver a ingresar. ¿Activar?`;
    if (!window.confirm(message)) return;
    void run(() => api(`/admin/users/${person.id}/status`, { method: 'PATCH', body: { isActive: !disable } }), disable ? 'Cuenta desactivada.' : 'Cuenta activada.');
  };

  return (
    <div className="space-y-3">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <ul className="space-y-3">
        {people.map((person) => (
          <li key={person.id}>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{person.name}</p>
                  <Muted>{person.email}</Muted>
                </div>
                <Badge tone={person.isActive ? 'success' : 'danger'}>{person.isActive ? 'Activa' : 'Desactivada'}</Badge>
              </div>
              <fieldset className="flex flex-wrap gap-2" disabled={busy}>
                <legend className="sr-only">Roles de {person.name}</legend>
                {ALL_ROLES.map((role) => {
                  const on = person.roles.includes(role);
                  return (
                    <label
                      key={role}
                      className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${on ? 'border-primary bg-primary text-white' : 'border-border bg-surface'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleRole(person, role)} />
                      {ROLE_LABELS[role]}
                    </label>
                  );
                })}
              </fieldset>
              <Button variant={person.isActive ? 'danger' : 'secondary'} disabled={busy} onClick={() => toggleStatus(person)}>
                {person.isActive ? 'Desactivar cuenta' : 'Activar cuenta'}
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---- Solicitudes de datos ----

type DataRequestAdmin = { id: string; kind: 'EXPORT' | 'DELETE'; status: 'PENDIENTE' | 'PROCESADA'; createdAt: string; user: { name: string; email: string } };

export function DataRequestList({ items }: { items: DataRequestAdmin[] }) {
  const { busy, notice, run } = useAction();
  if (items.length === 0) return <EmptyState title="No hay solicitudes en este estado" />;
  const process = (item: DataRequestAdmin) => {
    const note = window.prompt('Confirmá que ya atendiste esta solicitud (la eliminación técnica de datos se hace fuera de la app). Nota opcional:', '');
    if (note === null) return;
    void run(
      () => api(`/admin/data-requests/${item.id}`, { method: 'PATCH', body: { status: 'PROCESADA', ...(note.trim() ? { note: note.trim() } : {}) } }),
      'Solicitud marcada como procesada.',
    );
  };
  return (
    <div className="space-y-3">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <Card>
              <p className="font-semibold">{item.user.name}</p>
              <Muted>{item.user.email}</Muted>
              <Muted>
                {item.kind === 'EXPORT' ? 'Copia de datos' : 'Eliminación de datos'} · {formatDate(item.createdAt)}
              </Muted>
              {item.status === 'PENDIENTE' ? (
                <Button disabled={busy} onClick={() => process(item)}>
                  Marcar procesada
                </Button>
              ) : (
                <Badge tone="success">Procesada</Badge>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
