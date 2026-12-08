'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { ProfileMenu } from './client/profile-menu';
import { Icon, type IconName } from './icons';
import { useSessionUser } from './session-context';

// Navegación: Inicio · Agenda · Comunidad · Contenido. "Mi perfil" vive en el menú del avatar (arriba a la derecha).
// Barra inferior en el teléfono (como la app nativa) y barra superior en pantallas grandes.
const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Inicio', icon: 'home' },
  { href: '/agenda', label: 'Agenda', icon: 'calendar' },
  { href: '/comunidad', label: 'Comunidad', icon: 'people' },
  { href: '/contenido', label: 'Contenido', icon: 'library' },
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  if (href === '/comunidad') return pathname.startsWith('/comunidad') || pathname.startsWith('/oracion');
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const user = useSessionUser();
  // El calendario de la agenda usa todo el ancho, el panel uno amplio y el resto una columna de lectura.
  const isCalendar = pathname === '/agenda';
  const mainWidth = isCalendar ? 'max-w-7xl' : pathname.startsWith('/admin') ? 'max-w-5xl' : 'max-w-5xl md:max-w-3xl';

  // Sin sesión sólo se ven las pantallas de ingreso: encabezado simple, sin navegación.
  if (!user) {
    return (
      <div className="min-h-dvh">
        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex h-14 max-w-md items-center justify-center px-4">
            <span className="flex items-center gap-2 font-bold text-primary">
              <span className="grid size-8 place-items-center rounded-lg bg-primary text-xs text-white">TTL</span>
              <span>Comunidad</span>
            </span>
          </div>
        </header>
        <main id="contenido" className="mx-auto max-w-md px-4 pb-12 pt-6">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className={`mx-auto flex h-14 items-center justify-between gap-4 px-4 ${isCalendar ? 'max-w-7xl' : 'max-w-5xl'}`}>
          <Link href="/" className="flex items-center gap-2 font-bold text-primary">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-xs text-white">TTL</span>
            <span>Comunidad</span>
          </Link>
          <nav aria-label="Principal" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {TABS.map((tab) => (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={isActive(pathname, tab.href) ? 'page' : undefined}
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive(pathname, tab.href) ? 'bg-primary-light text-primary' : 'text-muted hover:text-text'
                    }`}>
                    {tab.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ProfileMenu name={user.name} />
        </div>
      </header>

      <main id="contenido" className={`mx-auto px-4 pb-28 pt-4 md:pb-12 ${mainWidth}`}>
        {children}
      </main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {TABS.map((tab) => {
            const active = isActive(pathname, tab.href);
            return (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? 'text-primary' : 'text-muted'}`}>
                  <Icon name={tab.icon} filled={false} />
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
