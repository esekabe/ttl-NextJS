import type { Metadata } from 'next';

import { PrayerForm } from '@/components/client/prayer-form';
import { PageTitle } from '@/components/ui';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Nueva petición' };

export default async function NuevaPeticionPage() {
  await requireUser('/oracion/nueva');
  return (
    <div className="space-y-4">
      <PageTitle subtitle="Tu pedido es privado: sólo lo verán vos y el equipo pastoral autorizado.">Nueva petición</PageTitle>
      <PrayerForm />
    </div>
  );
}
