'use client';

import { useState } from 'react';

import { Button, ButtonLink, Field, Muted, Notice } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { isValidEmail, validatePassword } from '@/lib/validation';

// La respuesta es la misma exista o no la cuenta, así que la pantalla tampoco revela si el email está registrado.
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (sent) {
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-bold">Revisá tu email</h2>
        <Muted>
          Si el email está registrado, te enviamos un enlace para elegir una nueva contraseña. Vence en 30 minutos y sólo se
          puede usar una vez.
        </Muted>
        <Muted>Si no llega en unos minutos, revisá la carpeta de spam.</Muted>
        <ButtonLink href="/ingresar" className="w-full">
          Volver a ingresar
        </ButtonLink>
      </div>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError('Ingresá un email válido.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api('/auth/password/forgot', { method: 'POST', body: { email: email.trim() } });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" error={error} />
      <Button type="submit" className="w-full" loading={submitting}>
        Enviar enlace
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (done) {
    return (
      <div className="space-y-3">
        <Notice kind="ok">Contraseña actualizada. Ya podés ingresar con tu nueva contraseña.</Notice>
        <ButtonLink href="/ingresar" className="w-full">
          Ingresar
        </ButtonLink>
      </div>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const passwordError = validatePassword(password);
    if (passwordError) return setError(passwordError);
    if (password !== confirm) return setError('Las contraseñas no coinciden.');
    setError(null);
    setSubmitting(true);
    try {
      await api('/auth/password/reset', { method: 'POST', body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Nueva contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" hint="Mínimo 8 caracteres." />
      <Field label="Repetir contraseña" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" error={error} />
      <Button type="submit" className="w-full" loading={submitting}>
        Guardar contraseña
      </Button>
    </form>
  );
}
