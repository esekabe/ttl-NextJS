import type { Metadata } from 'next';
import Link from 'next/link';

import { ForgotPasswordForm } from '@/components/client/password-forms';
import { AuthLayout } from '@/components/portal/auth-layout';

export const metadata: Metadata = { title: 'Recuperar contraseña' };

export default function RecuperarPage() {
  return (
    <AuthLayout title="Recuperá tu contraseña." subtitle="Ingresá el email de tu cuenta y te enviamos un enlace para crear una nueva contraseña.">
      <ForgotPasswordForm />
      <p className="mt-4">
        <Link href="/ingresar" className="text-sm font-bold text-text underline-offset-4 hover:underline">
          Volver a iniciar sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
