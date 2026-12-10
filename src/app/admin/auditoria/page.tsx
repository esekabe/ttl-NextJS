import type { Metadata } from 'next';

import { Button, Card, EmptyState, Forbidden, Muted, PageTitle } from '@/components/ui';
import { formatDateTime } from '@/lib/dates';
import { listAudit } from '@/server/admin';
import { RoleName } from '@/server/enums';
import { requireRole } from '@/server/session';

export const metadata: Metadata = { title: 'Auditoría' };

// Registro de cambios. Nunca guarda textos de oración ni contraseñas.
export default async function AuditoriaAdmin({ searchParams }: { searchParams: Promise<{ accion?: string }> }) {
  const { allowed } = await requireRole('/admin/auditoria', [RoleName.ADMIN]);
  if (!allowed) return <Forbidden />;
  const { accion } = await searchParams;
  const action = accion?.trim().slice(0, 60) || undefined;
  const logs = await listAudit({ action, limit: 100 });
  return (
    <div className="space-y-4">
      <PageTitle overline="Gestión">Seguimiento</PageTitle>
      <form className="flex flex-col gap-3 sm:flex-row sm:items-end" role="search">
        <div className="flex-1 space-y-1.5">
          <label htmlFor="accion" className="block text-sm font-semibold">
            Filtrar por acción (ej. admin., prayer., auth.login)
          </label>
          <input id="accion" name="accion" defaultValue={action ?? ''} autoCapitalize="none" className="min-h-12 w-full rounded-card border border-border bg-surface px-3.5" />
        </div>
        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
      </form>
      {logs.length === 0 ? (
        <EmptyState title="No hay registros para este filtro" />
      ) : (
        <ul className="space-y-2">
          {logs.map((log) => (
            <li key={log.id}>
              <Card>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <code className="font-semibold text-primary">{log.action}</code>
                  <Muted>{formatDateTime(log.createdAt)}</Muted>
                </div>
                <Muted>
                  {log.entity}
                  {log.entityId ? ` · ${log.entityId}` : ''}
                </Muted>
                {log.metadata ? <pre className="overflow-x-auto rounded bg-background p-2 text-xs text-muted">{JSON.stringify(log.metadata)}</pre> : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
