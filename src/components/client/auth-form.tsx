'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button, Chip, Field, Muted, Notice } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { isValidEmail, validatePassword } from '@/lib/validation';

type Mode = 'login' | 'register';
type Errors = Partial<Record<'name' | 'email' | 'password' | 'form', string>>;

// Sólo rutas internas como destino después de ingresar (evita redirecciones abiertas).
function safeNext(next: string | undefined): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export function AuthForm({ initialMode, next }: { initialMode: Mode; next?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Errors = {};
    if (mode === 'register' && name.trim().length < 2) nextErrors.name = 'Ingresá tu nombre.';
    if (!isValidEmail(email)) nextErrors.email = 'Ingresá un email válido.';
    const passwordError = mode === 'register' ? validatePassword(password) : password ? null : 'Ingresá tu contraseña.';
    if (passwordError) nextErrors.password = passwordError;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await api('/auth/register', { method: 'POST', body: { name: name.trim(), email: email.trim(), password } });
      } else {
        await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      }
      router.replace(safeNext(next));
      router.refresh();
    } catch (error) {
      setErrors({ form: errorMessage(error) });
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="flex gap-2" role="group" aria-label="Elegí una opción">
        <Chip selected={mode === 'login'} onClick={() => setMode('login')}>
          Iniciar sesión
        </Chip>
        <Chip selected={mode === 'register'} onClick={() => setMode('register')}>
          Crear cuenta
        </Chip>
      </div>
      {mode === 'register' ? (
        <Field label="Nombre" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" error={errors.name} />
      ) : null}
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        autoCapitalize="none"
        error={errors.email}
      />
      <Field
        label="Contraseña"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        error={errors.password}
        hint={mode === 'register' ? 'Mínimo 8 caracteres.' : undefined}
      />
      {errors.form ? <Notice kind="error">{errors.form}</Notice> : null}
      {mode === 'register' ? <Muted>Usamos tus datos sólo para gestionar tu participación en TTL.</Muted> : null}
      <Button type="submit" className="w-full" loading={submitting}>
        {mode === 'register' ? 'Crear cuenta' : 'Ingresar'}
      </Button>
      {mode === 'login' ? (
        <p className="text-center">
          <Link href="/recuperar" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Olvidé mi contraseña
          </Link>
        </p>
      ) : null}
    </form>
  );
}
