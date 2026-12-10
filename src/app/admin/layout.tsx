import type { Metadata } from 'next';

import { Forbidden } from '@/components/ui';
import { requireRole } from '@/server/session';

import { PANEL_ROLES } from './sections';

export const metadata: Metadata = { title: { default: 'Panel', template: '%s · Panel TTL' }, robots: { index: false } };

// Acceso al panel: editores, administradores y líderes. Cada página vuelve a verificar su rol.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { allowed } = await requireRole('/admin', PANEL_ROLES);
  if (!allowed) return <Forbidden />;
  return (
    <div className="space-y-5">{children}</div>
  );
}
