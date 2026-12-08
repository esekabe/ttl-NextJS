import type { Metadata } from 'next';

import { ResetPasswordForm } from '@/components/client/password-forms';
import { ButtonLink, Muted, PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Nueva contraseña', referrer: 'no-referrer' };

// Se abre desde el enlace del correo: /restablecer?token=...
export default async function RestablecerPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <PageTitle>Enlace incompleto</PageTitle>
        <Muted>Abrí el enlace completo que llegó a tu email, o pedí uno nuevo.</Muted>
        <ButtonLink href="/recuperar" className="w-full">
          Pedir un enlace nuevo
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle subtitle="Usá al menos 8 caracteres. Al cambiarla se cierran tus sesiones abiertas en otros dispositivos.">
        Elegí una nueva contraseña
      </PageTitle>
      <ResetPasswordForm token={token} />
    </div>
  );
}
