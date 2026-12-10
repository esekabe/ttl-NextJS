import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AuthForm } from '@/components/client/auth-form';
import { AuthLayout } from '@/components/portal/auth-layout';
import { getCurrentUser } from '@/server/session';

export const metadata: Metadata = { title: 'Ingresar' };

// Ingreso a Mi TTL: iniciar sesión o crear una cuenta. Después se entra al portal (o a la página pedida).
export default async function IngresarPage({ searchParams }: { searchParams: Promise<{ next?: string; modo?: string }> }) {
  const { next, modo } = await searchParams;
  if (await getCurrentUser()) redirect(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
  return (
    <AuthLayout title="Bienvenido a Mi TTL." subtitle="Ingresá o creá tu cuenta para inscribirte a encuentros, ver los mensajes y pedir oración.">
      <AuthForm initialMode={modo === 'registro' ? 'register' : 'login'} next={next} />
    </AuthLayout>
  );
}
