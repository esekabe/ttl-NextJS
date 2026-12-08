'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button, Field, Muted, Switch } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { PRAYER_MAX_LENGTH, validatePrayerText } from '@/lib/validation';

// El texto de la petición nunca se registra en logs, analítica ni notificaciones.
export function PrayerForm() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [contactRequested, setContactRequested] = useState(false);
  const [shareWithCommunity, setShareWithCommunity] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validatePrayerText(text);
    setError(validationError);
    if (validationError) return;
    setSubmitting(true);
    try {
      await api('/prayer/requests', { method: 'POST', body: { text: text.trim(), contactRequested, shareWithCommunity } });
      router.replace('/oracion?enviada=1');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field
        label="Tu petición"
        multiline
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError(null);
        }}
        maxLength={PRAYER_MAX_LENGTH}
        placeholder="Escribí lo que querés que oremos."
        error={error}
        hint={`${text.trim().length}/${PRAYER_MAX_LENGTH} caracteres`}
      />
      <div className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        <Switch
          label="Quiero que alguien del equipo me contacte"
          description="Un responsable pastoral autorizado podría escribirte para acompañarte."
          checked={contactRequested}
          onChange={setContactRequested}
        />
        <Switch
          label="Compartir con la comunidad"
          description="Opcional. Tu nombre no se mostrará. Podés cambiar esta decisión más adelante."
          checked={shareWithCommunity}
          onChange={setShareWithCommunity}
        />
      </div>
      <Muted>Solo vos y los responsables autorizados podrán ver esta petición. Lo que escribas se usa únicamente para orar por vos.</Muted>
      <Button type="submit" className="w-full" loading={submitting}>
        Enviar petición
      </Button>
    </form>
  );
}

export function ConsentSwitch({ id, initial }: { id: string; initial: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const change = async (next: boolean) => {
    setBusy(true);
    setValue(next);
    try {
      await api(`/prayer/requests/${id}/consent`, { method: 'PATCH', body: { shareWithCommunity: next } });
      router.refresh();
    } catch (error) {
      setValue(!next);
      window.alert(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return <Switch label="Compartir con la comunidad (sin tu nombre)" checked={value} onChange={change} disabled={busy} />;
}
