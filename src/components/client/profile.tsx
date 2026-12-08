'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button, Field, Muted, Notice, Switch } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { ensurePushSubscription, pushOutcomeMessage, removePushSubscription } from '@/lib/push-client';
import type { NotificationPrefs } from '@/lib/types';
import { isValidPhone } from '@/lib/validation';

export function PhoneForm({ initial }: { initial: string | null }) {
  const [phone, setPhone] = useState(initial ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = phone.trim();
    if (trimmed && !isValidPhone(trimmed)) {
      setError('El teléfono no tiene un formato válido.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await api('/users/me', { method: 'PATCH', body: { phone: trimmed || null } });
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-3">
      <Field
        label="Teléfono (opcional)"
        type="tel"
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value);
          setSaved(false);
        }}
        placeholder="+54 351 000 0000"
        autoComplete="tel"
        error={error}
        hint={saved ? 'Guardamos tu teléfono.' : undefined}
      />
      <Button type="submit" variant="secondary" loading={saving}>
        Guardar teléfono
      </Button>
    </form>
  );
}

const PREF_LABELS: { key: keyof NotificationPrefs; label: string }[] = [
  { key: 'events', label: 'Recordatorios de actividades' },
  { key: 'sermons', label: 'Nuevas prédicas' },
  { key: 'news', label: 'Noticias' },
  { key: 'prayer', label: 'Novedades de mis peticiones' },
];

// Opt-in: ningún aviso está activo por defecto. El permiso del navegador se pide sólo al activar uno.
export function NotificationPreferences({ initial }: { initial: NotificationPrefs }) {
  const [prefs, setPrefs] = useState(initial);
  const [busy, setBusy] = useState<keyof NotificationPrefs | null>(null);
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const change = async (key: keyof NotificationPrefs, value: boolean) => {
    setBusy(key);
    setNotice(null);
    try {
      const updated = await api<NotificationPrefs>('/users/me/preferences', { method: 'PATCH', body: { [key]: value } });
      setPrefs(updated);
      if (value) {
        const outcome = await ensurePushSubscription().catch(() => 'unsupported' as const);
        const message = pushOutcomeMessage(outcome);
        if (message) setNotice({ kind: 'info', text: message });
      }
    } catch (error) {
      setNotice({ kind: 'error', text: `No pudimos guardar el cambio. ${errorMessage(error)}` });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2">
      <Muted>Ningún aviso está activado por defecto. Elegí sólo lo que querés recibir.</Muted>
      <div className="divide-y divide-border">
        {PREF_LABELS.map((pref) => (
          <Switch key={pref.key} label={pref.label} checked={prefs[pref.key]} disabled={busy !== null} onChange={(value) => change(pref.key, value)} />
        ))}
      </div>
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
    </div>
  );
}

export function DataRequestButtons({ count }: { count: number }) {
  const router = useRouter();
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const request = async (kind: 'EXPORT' | 'DELETE') => {
    const isDelete = kind === 'DELETE';
    const confirmed = window.confirm(
      isDelete
        ? '¿Solicitar la eliminación de tus datos? El equipo revisará tu solicitud. Después de procesarla no se puede deshacer.'
        : '¿Solicitar una copia de tus datos? Te la enviaremos cuando la solicitud sea procesada.',
    );
    if (!confirmed) return;
    try {
      await api('/users/me/data-requests', { method: 'POST', body: { kind } });
      setNotice({ kind: 'ok', text: 'Registramos tu solicitud.' });
      router.refresh();
    } catch (error) {
      setNotice({ kind: 'error', text: `No pudimos registrar la solicitud. ${errorMessage(error)}` });
    }
  };

  return (
    <div className="space-y-3">
      <Muted>Podés pedir una copia de tus datos o la eliminación de tu cuenta (Ley 25.326).</Muted>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="secondary" onClick={() => request('EXPORT')}>
          Solicitar copia de mis datos
        </Button>
        <Button variant="danger" onClick={() => request('DELETE')}>
          Solicitar eliminación de datos
        </Button>
      </div>
      {count > 0 ? <Muted>Solicitudes registradas: {count}</Muted> : null}
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
    </div>
  );
}

export function CancelRegistrationButton({ eventId, title }: { eventId: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm(`¿Querés cancelar tu inscripción a "${title}"?`)) return;
    setBusy(true);
    try {
      await api(`/events/${eventId}/registration`, { method: 'DELETE' });
      router.refresh();
    } catch (error) {
      window.alert(`No pudimos cancelar. ${errorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="danger" loading={busy} onClick={cancel}>
      Cancelar inscripción
    </Button>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const logout = async () => {
    setBusy(true);
    try {
      await removePushSubscription();
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Si el servidor no responde, igual se refresca: la cookie vencida se ignora.
    }
    router.replace('/ingresar');
    router.refresh();
  };
  return (
    <Button variant="secondary" loading={busy} onClick={logout}>
      Cerrar sesión
    </Button>
  );
}
