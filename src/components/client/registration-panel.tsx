'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button, ButtonLink, Muted, Notice } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { ensurePushSubscription, pushOutcomeMessage } from '@/lib/push-client';

type Result = { status: 'REGISTERED' | 'ALREADY_REGISTERED' | 'CANCELLED' | 'NOT_REGISTERED' };

// Inscripción y cancelación (idempotentes en el servidor) y oferta opt-in de recordatorios.
export function RegistrationPanel({
  eventId,
  registered,
  isFull,
  isLoggedIn,
  remindersOn,
}: {
  eventId: string;
  registered: boolean;
  isFull: boolean;
  isLoggedIn: boolean;
  remindersOn: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [offerReminders, setOfferReminders] = useState(false);

  if (!isLoggedIn) {
    return (
      <ButtonLink href={`/ingresar?next=/agenda/${eventId}`} className="w-full">
        Ingresá para inscribirte
      </ButtonLink>
    );
  }

  const toggle = async () => {
    if (registered && !window.confirm('¿Querés cancelar tu inscripción? Liberamos tu lugar para otra persona.')) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await api<Result>(`/events/${eventId}/registration`, { method: registered ? 'DELETE' : 'POST' });
      if (result.status === 'REGISTERED') {
        setNotice({ kind: 'ok', text: '¡Listo! Quedaste inscripto a la actividad.' });
        if (!remindersOn) setOfferReminders(true);
      } else if (result.status === 'CANCELLED') {
        setNotice({ kind: 'ok', text: 'Inscripción cancelada. Liberamos tu lugar para otra persona.' });
      }
      router.refresh();
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const acceptReminders = async () => {
    setOfferReminders(false);
    try {
      await api('/users/me/preferences', { method: 'PATCH', body: { events: true } });
      const outcome = await ensurePushSubscription().catch(() => 'unsupported' as const);
      setNotice({ kind: 'ok', text: pushOutcomeMessage(outcome) ?? 'Te vamos a avisar antes de la actividad.' });
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
    }
  };

  return (
    <div className="space-y-3">
      {registered ? <Muted>Ya estás inscripto. Si no podés asistir, cancelá para liberar tu lugar.</Muted> : null}
      <Button className="w-full" variant={registered ? 'danger' : 'primary'} disabled={!registered && isFull} loading={busy} onClick={toggle}>
        {registered ? 'Cancelar inscripción' : isFull ? 'Cupo completo' : 'Inscribirme'}
      </Button>
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      {offerReminders ? (
        <div className="space-y-3 rounded-card border border-border bg-surface p-4">
          <p className="font-semibold">¿Querés recordatorios?</p>
          <Muted>Te avisamos antes de la actividad. Podés desactivarlos cuando quieras desde tu perfil.</Muted>
          <div className="flex gap-2">
            <Button onClick={acceptReminders}>Sí, avisame</Button>
            <Button variant="secondary" onClick={() => setOfferReminders(false)}>
              No, gracias
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
