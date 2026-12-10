import type { Metadata } from 'next';

import { PeopleList } from '@/components/admin/misc';
import { Button, Forbidden, PageTitle } from '@/components/ui';
import { ROLE_LABELS, type Role } from '@/lib/types';
import { listUsers } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Personas' };

export default async function PersonasAdmin({ searchParams }: { searchParams: Promise<{ q?: string; rol?: string }> }) {
  const { user, allowed } = await requireRole('/admin/personas', [RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const { q, rol } = await searchParams;
  const role = rol && rol in RoleName ? (rol as Role) : undefined;
  const people = await listUsers({ q: q?.trim().slice(0, 120) || undefined, role, limit: 100 });

  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión">Personas</PageTitle>
      <form className="grid gap-3 rounded-card border border-border bg-surface p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end" role="search">
        <div className="space-y-1.5">
          <label htmlFor="q" className="block text-sm font-semibold">
            Buscar por nombre o email
          </label>
          <input id="q" name="q" defaultValue={q ?? ''} className="min-h-12 w-full rounded-card border border-border px-3.5" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rol" className="block text-sm font-semibold">
            Rol
          </label>
          <select id="rol" name="rol" defaultValue={role ?? ''} className="min-h-12 w-full rounded-card border border-border bg-surface px-3">
            <option value="">Todos</option>
            {(Object.keys(ROLE_LABELS) as Role[]).map((value) => (
              <option key={value} value={value}>
                {ROLE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>
      <PeopleList people={people.map(({ id, name, email, isActive, roles }) => ({ id, name, email, isActive, roles }))} currentUserId={user.id} />
    </div>
  );
}
