import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { AppShell } from '@/components/app-shell';
import { ServiceWorker } from '@/components/service-worker';
import { SessionProvider } from '@/components/session-context';
import { isPublicPage } from '@/lib/public-pages';
import { getCurrentUser } from '@/server/session';

import './globals.css';

export const metadata: Metadata = {
  title: { default: 'TTL Comunidad', template: '%s · TTL Comunidad' },
  description: 'Toma Tu Lugar (Córdoba): agenda, prédicas, oración y comunidad.',
  applicationName: 'TTL Comunidad',
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'TTL', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#1F3A5F',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // La sesión se lee de la cookie httpOnly en el servidor: todas las páginas se renderizan por request.
  // Sin sesión válida, sólo se ven las páginas de ingreso (proxy.ts ya redirige si no hay cookie;
  // acá se cubre el caso de una cookie vencida o de una cuenta desactivada).
  const user = await getCurrentUser();
  const path = (await headers()).get('x-ttl-path') ?? '/';
  if (!user && !isPublicPage(path)) {
    redirect(path === '/' ? '/ingresar' : `/ingresar?next=${encodeURIComponent(path)}`);
  }
  return (
    <html lang="es-AR">
      <body className="font-sans antialiased">
        <SessionProvider user={user}>
          <AppShell>{children}</AppShell>
        </SessionProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
