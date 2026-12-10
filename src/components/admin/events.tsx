'use client';

import { useState } from 'react';

import { Button, ButtonLink, Field, Notice, Select } from '@/components/ui';
import { api } from '@/lib/api-client';

import { useAction } from './use-action';

type EventForm = {
  title: string;
  kind: 'REUNION' | 'EVENTO' | 'CONFERENCIA';
  capacity: string;
  date: string;
  time: string;
  place: string;
  description: string;
  organizerId: string;
};

const KIND_OPTIONS = [
  { value: 'REUNION', label: 'Reunión' },
  { value: 'EVENTO', label: 'Evento' },
  { value: 'CONFERENCIA', label: 'Conferencia' },
];

export function EventEditor({
  id,
  initial,
  leaders,
  canChooseLeader,
  registered,
  returnTo,
}: {
  id: string | null;
  initial: EventForm;
  leaders: { id: string; name: string }[];
  canChooseLeader: boolean;
  registered: number;
  /** Página a la que se vuelve al guardar (por ejemplo, el calendario en el día elegido). */
  returnTo?: string | null;
}) {
  const { busy, notice, run, router } = useAction();
  const [form, setForm] = useState(initial);
  const set = (key: keyof EventForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const body: Record<string, unknown> = {
      title: form.title.trim(),
      kind: form.kind,
      capacity: Number(form.capacity),
      date: form.date,
      time: form.time,
      place: form.place.trim(),
      description: form.description.trim(),
    };
    // Sólo editores y administradores pueden asignar o cambiar el líder responsable.
    if (canChooseLeader && form.organizerId) body.organizerId = form.organizerId;
    const ok = await run(() => api(id ? `/events/${id}` : '/events', { method: id ? 'PATCH' : 'POST', body }), id ? 'Cambios guardados.' : undefined);
    if (ok && returnTo) router.push(returnTo);
    else if (ok && !id) router.push('/admin/agenda');
  };

  return (
    <form onSubmit={save} className="space-y-4">
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      <Field label="Título" value={form.title} onChange={set('title')} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Tipo" value={form.kind} onChange={set('kind')} options={KIND_OPTIONS} />
        <Field
          label="Cupo"
          type="number"
          min={Math.max(1, registered)}
          max={10000}
          value={form.capacity}
          onChange={set('capacity')}
          hint={id ? `No puede ser menor a ${registered} inscriptos.` : undefined}
          required
        />
        <Field label="Fecha" type="date" value={form.date} onChange={set('date')} required />
        <Field label="Hora (Córdoba)" type="time" value={form.time} onChange={set('time')} required />
      </div>
      <Field label="Lugar" value={form.place} onChange={set('place')} required />
      <Field label="Descripción" multiline value={form.description} onChange={set('description')} maxLength={2000} />
      {canChooseLeader ? (
        <Select
          label="Líder responsable"
          value={form.organizerId}
          onChange={set('organizerId')}
          options={[{ value: '', label: 'Sin asignar' }, ...leaders.map((leader) => ({ value: leader.id, label: leader.name }))]}
        />
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          {id ? 'Guardar cambios' : 'Crear actividad'}
        </Button>
        <ButtonLink href={returnTo ?? '/admin/agenda'} variant="ghost">
          {returnTo ? 'Cancelar' : 'Volver'}
        </ButtonLink>
      </div>
    </form>
  );
}
