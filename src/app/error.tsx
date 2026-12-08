'use client';

import { Button, EmptyState } from '@/components/ui';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState title="Algo salió mal" text="No pudimos cargar esta sección. Intentá de nuevo en unos segundos.">
      <Button variant="secondary" onClick={reset}>
        Reintentar
      </Button>
    </EmptyState>
  );
}
