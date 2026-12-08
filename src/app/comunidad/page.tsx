import type { Metadata } from 'next';

import { Icon, type IconName } from '@/components/icons';
import { Badge, Card, Muted, PageTitle, SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Comunidad' };

const PHASE_2: { title: string; text: string; icon: IconName }[] = [
  { title: 'Grupos', text: 'Directorio de grupos por tipo y zona.', icon: 'home' },
  { title: 'Ministerios y servicio', text: 'Áreas para postularte como voluntario.', icon: 'hand' },
  { title: 'Formación y discipulado', text: 'Cursos, estudios y rutas de crecimiento.', icon: 'school' },
];

export default function ComunidadPage() {
  return (
    <div className="space-y-3">
      <PageTitle>Comunidad</PageTitle>
      <SectionTitle>Casa de Oración</SectionTitle>
      <Card href="/oracion" label="Abrir Casa de Oración">
        <div className="flex items-center gap-3">
          <Icon name="heart" className="shrink-0 text-primary" width={28} height={28} />
          <div className="space-y-1">
            <p className="font-semibold">Horarios y peticiones de oración</p>
            <Muted>Compartí tu pedido de forma privada. Solo lo verán vos y el equipo autorizado.</Muted>
          </div>
        </div>
      </Card>

      <SectionTitle>Próximamente</SectionTitle>
      {PHASE_2.map((item) => (
        <Card key={item.title}>
          <div className="flex items-center gap-3">
            <Icon name={item.icon} className="shrink-0 text-muted" width={26} height={26} />
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">{item.title}</p>
                <Badge>Fase 2</Badge>
              </div>
              <Muted>{item.text}</Muted>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
