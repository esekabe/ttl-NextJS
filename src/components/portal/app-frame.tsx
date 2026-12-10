'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { isStandalonePage } from '@/lib/public-pages';
import type { Role } from '@/lib/types';

import { PortalShell } from './portal-shell';

// Decide en cada navegación si la página va dentro del portal (barra lateral de Mi TTL) o a pantalla completa
// (sitio público e ingreso). Tiene que ser un componente de cliente: el layout raíz no se vuelve a renderizar al
// navegar dentro de la app, así que si se decidiera ahí, al ir del portal a /sitio quedaría la barra lateral.
export function AppFrame({ user, children }: { user: { name: string; roles: Role[] } | null; children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  if (!user || isStandalonePage(pathname, true)) return <>{children}</>;
  return <PortalShell user={user}>{children}</PortalShell>;
}
