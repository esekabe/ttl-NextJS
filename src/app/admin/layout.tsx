import type { Metadata } from 'next';

import { AdminNav } from '@/components/admin/admin-nav';
import { Forbidden } from '@/components/ui';
import type { Role } from '@/lib/types';
import { requireRole } from '@/server/session';

import { PANEL_ROLES, visibleSections } from './sections';

export const metadata: Metadata = { title: { default: 'Panel', template: '%s · Panel TTL' }, robots: { index: false } };

// Acceso al panel: editores, administradores y líderes. Cada página vuelve a verificar su rol.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, allowed } = await requireRole('/admin', PANEL_ROLES);
  if (!allowed) return <Forbidden />;
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">Panel de administración</p>
      <AdminNav sections={visibleSections(user.roles as Role[]).map(({ href, title }) => ({ href, title }))} />
      {children}
    </div>
  );
}
