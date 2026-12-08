import { ButtonLink, EmptyState } from '@/components/ui';

export default function NotFound() {
  return (
    <EmptyState title="No encontramos esta página" text="Puede que el enlace esté incompleto o que el contenido ya no esté publicado.">
      <ButtonLink href="/" variant="secondary">
        Volver al inicio
      </ButtonLink>
    </EmptyState>
  );
}
