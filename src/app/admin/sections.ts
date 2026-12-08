import type { Role } from '@/lib/types';

// Secciones del panel y quién las ve. La app sólo oculta: la API vuelve a verificar cada acción.
export const PANEL_ROLES: Role[] = ['EDITOR', 'ADMIN', 'LIDER'];

export const SECTIONS: { href: string; title: string; text: string; roles: Role[] }[] = [
  { href: '/admin', title: 'Resumen', text: 'Indicadores y accesos.', roles: ['EDITOR', 'ADMIN', 'LIDER'] },
  { href: '/admin/contenidos', title: 'Contenidos', text: 'Prédicas y noticias: crear, editar y publicar.', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/agenda', title: 'Agenda', text: 'Actividades, cupos e inscriptos.', roles: ['EDITOR', 'ADMIN', 'LIDER'] },
  { href: '/admin/en-vivo', title: 'En vivo', text: 'Activar el aviso "EN VIVO" y su enlace.', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/notificaciones', title: 'Notificaciones', text: 'Avisos a quienes los aceptaron.', roles: ['EDITOR', 'ADMIN'] },
  { href: '/admin/oracion', title: 'Oración', text: 'Asignar peticiones a pastoral y publicar horarios.', roles: ['ADMIN'] },
  { href: '/admin/personas', title: 'Personas', text: 'Roles y cuentas.', roles: ['ADMIN'] },
  { href: '/admin/solicitudes', title: 'Solicitudes de datos', text: 'Exportación y eliminación (Ley 25.326).', roles: ['ADMIN'] },
  { href: '/admin/auditoria', title: 'Auditoría', text: 'Registro de cambios.', roles: ['ADMIN'] },
];

export function visibleSections(roles: Role[]) {
  return SECTIONS.filter((section) => section.roles.some((role) => roles.includes(role)));
}
