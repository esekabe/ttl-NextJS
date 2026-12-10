import type { Metadata } from 'next';

import { ResetPasswordForm } from '@/components/client/password-forms';
import { AuthLayout } from '@/components/portal/auth-layout';
import { ButtonLink } from '@/components/ui';

export const metadata: Metadata = { title: 'Nueva contraseña', referrer: 'no-referrer' };

// Se abre desde el enlace del correo: /restablecer?token=...
export default async function RestablecerPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <AuthLayout title="Enlace incompleto." subtitle="Abrí el enlace completo que llegó a tu email, o pedí uno nuevo.">
        <ButtonLink href="/recuperar" className="w-full">
          Pedir un enlace nuevo
        </ButtonLink>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Elegí una nueva contraseña." subtitle="Usá al menos 8 caracteres. Al cambiarla se cierran tus sesiones abiertas en otros dispositivos.">
      <ResetPasswordForm token={token} />
    </AuthLayout>
  );
}
