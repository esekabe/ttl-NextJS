import { redirect } from 'next/navigation';

// "Comunidad" pasó a ser "Conectar y oración" en el diseño de la maqueta v7.
export default function ComunidadPage() {
  redirect('/oracion');
}
