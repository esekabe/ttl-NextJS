import { Spinner } from '@/components/ui';

export default function Loading() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
      <Spinner /> Cargando…
    </div>
  );
}
