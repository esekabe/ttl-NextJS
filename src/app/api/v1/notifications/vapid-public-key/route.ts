import { route } from '@/server/http';

// Clave pública VAPID para suscribirse a Web Push desde el navegador.
export const GET = route({ access: 'public' }, async () => ({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null }));
