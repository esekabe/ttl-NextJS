import type { Role } from '@/lib/types';

import type { PtIconName } from './pt-icon';

// Menú lateral del portal Mi TTL. Nombres de la maqueta v7 donde coinciden con una función existente;
// cada ítem se muestra sólo a los roles indicados (la API vuelve a verificar cada acción).
export type NavItem = { href: string; label: string; icon: PtIconName; roles?: Role[]; also?: string[] };

export const SPACE_NAV: NavItem[] = [
  { href: '/', label: 'Inicio', icon: 'home' },
  { href: '/agenda', label: 'Agenda', icon: 'calendar' },
  { href: '/contenido', label: 'Formación y mensajes', icon: 'book' },
  { href: '/oracion', label: 'Conectar y oración', icon: 'heart', also: ['/comunidad'] },
  { href: '/pastoral', label: 'Bandeja pastoral', icon: 'shield', roles: ['PASTORAL'] },
  { href: '/perfil', label: 'Mi perfil', icon: 'settings' },
];

export const MANAGE_NAV: NavItem[] = [
  { href: '/admin', label: 'Resumen', icon: 'chart', roles: ['EDITOR', 'ADMIN', 'LIDER'] },
  { href: '/admin/agenda', label: 'Gestión de actividades', icon: 'calendar', roles: ['EDITOR', 'ADMIN', 'LIDER'] },
  { href: '/admin/contenidos', label: 'Comunicaciones y contenido', icon: 'layers', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/notificaciones', label: 'Notificaciones', icon: 'bell', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/en-vivo', label: 'Transmisión en vivo', icon: 'live', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/personas', label: 'Personas', icon: 'users', roles: ['ADMIN'] },
  { href: '/admin/oracion', label: 'Peticiones de oración', icon: 'heart', roles: ['ADMIN'] },
  { href: '/admin/solicitudes', label: 'Solicitudes de datos', icon: 'inbox', roles: ['ADMIN'] },
  { href: '/admin/auditoria', label: 'Seguimiento', icon: 'shield', roles: ['ADMIN'] },
];

export function visible(items: NavItem[], roles: Role[]): NavItem[] {
  return items.filter((item) => !item.roles || item.roles.some((role) => roles.includes(role)));
}

// Ítem activo: el de prefijo más largo que coincide con la ruta actual.
export function activeHref(pathname: string, items: NavItem[]): string | null {
  let best: string | null = null;
  for (const item of items) {
    const prefixes = [item.href, ...(item.also ?? [])];
    for (const prefix of prefixes) {
      const match = prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`);
      if (match && (!best || prefix.length > best.length)) best = item.href;
    }
  }
  return best;
}

export function roleSummary(roles: Role[]): string {
  if (roles.includes('ADMIN')) return 'Administración · gestión de la plataforma';
  if (roles.includes('EDITOR')) return 'Edición · contenidos y agenda';
  if (roles.includes('PASTORAL')) return 'Equipo pastoral · acompañamiento';
  if (roles.includes('LIDER')) return 'Liderazgo · actividades a cargo';
  if (roles.includes('MIEMBRO')) return 'Miembro de la casa';
  return 'Mi espacio personal';
}
