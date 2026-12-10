'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { ProfileMenu } from '@/components/client/profile-menu';
import type { Role } from '@/lib/types';
import { useLogout } from '@/lib/use-logout';

import { activeHref, MANAGE_NAV, roleSummary, SPACE_NAV, visible, type NavItem } from './nav';
import { PtIcon } from './pt-icon';

// Portal privado "Mi TTL" con el diseño de la maqueta v7: barra lateral oscura, barra superior blanca y
// contenido en tarjetas. En el teléfono la barra lateral se abre como panel desde el botón de menú.
export function PortalShell({ user, children }: { user: { name: string; roles: Role[] }; children: ReactNode }) {
  const pathname = usePathname();
  // El panel queda abierto sólo en la página donde se abrió: al navegar se cierra solo.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (value: boolean) => setOpenAt(value ? pathname : null);
  const { logout, leaving } = useLogout();
  const space = visible(SPACE_NAV, user.roles);
  const manage = visible(MANAGE_NAV, user.roles);
  const active = activeHref(pathname, [...space, ...manage]);
  const crumb = [...space, ...manage].find((item) => item.href === active)?.label ?? 'Mi TTL';

  // Cierra el panel con Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpenAt(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const link = (item: NavItem) => (
    <Link key={item.href} href={item.href} aria-current={item.href === active ? 'page' : undefined} className={item.href === active ? 'active' : undefined}>
      <PtIcon name={item.icon} />
      {item.label}
    </Link>
  );

  return (
    <div className="ttl-private">
      <a href="#pt-contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Saltar al contenido
      </a>
      <div className="pt-shell">
        <aside className={`pt-side${open ? ' open' : ''}`} aria-label="Menú de Mi TTL">
          <Link href="/" className="logo" aria-label="Mi TTL, inicio">
            <span className="ttl-brandmark" role="img" aria-label="TTL Iglesia — Una familia de fe" />
          </Link>
          <div>
            <div className="pt-label">Mi espacio</div>
            <nav className="pt-nav">{space.map(link)}</nav>
          </div>
          {manage.length > 0 ? (
            <div>
              <div className="pt-label">Gestión</div>
              <nav className="pt-nav">{manage.map(link)}</nav>
            </div>
          ) : null}
          <div className="pt-sidefoot">
            <small>{roleSummary(user.roles)}</small>
            <Link href="/sitio" className="pt-back">
              ← Volver al sitio público
            </Link>
            <button type="button" className="pt-back" onClick={logout} disabled={leaving}>
              <PtIcon name="logout" /> {leaving ? 'Cerrando sesión…' : 'Cerrar sesión'}
            </button>
          </div>
        </aside>
        {open ? <button type="button" aria-label="Cerrar menú" className="fixed inset-0 z-30 bg-transparent min-[721px]:hidden" onClick={() => setOpen(false)} /> : null}

        <div className="pt-main">
          <header className="pt-top">
            <div className="pt-top-left">
              <button type="button" className="pt-btn alt sm pt-mobile" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(true)}>
                <PtIcon name="menu" />
              </button>
              <span className="pt-crumb">{crumb}</span>
            </div>
            <ProfileMenu name={user.name} />
          </header>
          <main id="pt-contenido" className="pt-body">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
