import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AuthForm } from '@/components/client/auth-form';
import { getCurrentUser } from '@/server/session';

export const metadata: Metadata = { title: 'Ingresar' };

// Primera pantalla de la app: iniciar sesión o crear una cuenta. Después se entra al inicio (o a la página pedida).
export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ next?: string; modo?: string }> }) {
  const { next, modo } = await searchParams;
  if (await getCurrentUser()) redirect(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-bold text-text">Bienvenido a TTL</h1>
        <p className="text-sm leading-5 text-muted">
          Ingresá o creá tu cuenta para ver la agenda, las prédicas, pedir oración y ser parte de la comunidad.
        </p>
      </div>
      <div className="rounded-card border border-border bg-surface p-5 shadow-sm">
        <AuthForm initialMode={modo === 'registro' ? 'register' : 'login'} next={next} />
      </div>
    </div>
  );
}
