import type { Metadata } from 'next';

import { ForgotPasswordForm } from '@/components/client/password-forms';
import { BackLink, PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Recuperar contraseña' };

export default function RecuperarPage() {
  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle subtitle="Ingresá el email de tu cuenta y te enviamos un enlace para crear una nueva contraseña.">
        Recuperar contraseña
      </PageTitle>
      <ForgotPasswordForm />
      <BackLink href="/ingresar">Volver a iniciar sesión</BackLink>
    </div>
  );
}
