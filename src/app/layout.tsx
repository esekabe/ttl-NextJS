import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { ServiceWorker } from '@/components/service-worker';
import { AppFrame } from '@/components/portal/app-frame';
import { SessionProvider } from '@/components/session-context';
import { isPublicPage } from '@/lib/public-pages';
import type { Role } from '@/lib/types';
import { getCurrentUser } from '@/server/session';

import './fonts.css';
import './globals.css';

// Tipografía de la maqueta TTL v7 (Barlow), alojada en el proyecto: no depende de Google Fonts.

export const metadata: Metadata = {
  title: { default: 'TTL Iglesia Córdoba · Una familia de fe', template: '%s · Mi TTL' },
  description: 'TTL Iglesia, Córdoba: una casa para Su presencia. Agenda, mensajes, oración y comunidad.',
  applicationName: 'Mi TTL',
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Mi TTL', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#f4f4f4',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // La sesión se lee de la cookie httpOnly en el servidor: todas las páginas se renderizan por request.
  // Sin sesión válida sólo se ven el sitio público y las páginas de ingreso (proxy.ts ya redirige si no hay
  // cookie; acá se cubre el caso de una cookie vencida o de una cuenta desactivada).
  const user = await getCurrentUser();
  const path = (await headers()).get('x-ttl-path') ?? '/';
  if (!user && !isPublicPage(path)) {
    redirect(`/ingresar?next=${encodeURIComponent(path)}`);
  }

  return (
    <html lang="es-AR">
      <body className="antialiased">
        <SessionProvider user={user}>
          <AppFrame user={user ? { name: user.name, roles: user.roles as Role[] } : null}>{children}</AppFrame>
        </SessionProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
