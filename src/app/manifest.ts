import type { MetadataRoute } from 'next';

// Manifiesto de la PWA: permite instalar TTL Comunidad en el teléfono desde el navegador.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TTL Comunidad',
    short_name: 'TTL',
    description: 'Toma Tu Lugar (Córdoba): agenda, prédicas, oración y comunidad.',
    lang: 'es-AR',
    start_url: '/',
    display: 'standalone',
    background_color: '#F6F6F4',
    theme_color: '#1F3A5F',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
