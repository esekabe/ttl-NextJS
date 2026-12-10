'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { api } from './api-client';
import { removePushSubscription } from './push-client';

// Cierra la sesión (y da de baja las notificaciones de este navegador) y vuelve al sitio público.
export function useLogout() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const logout = async () => {
    setLeaving(true);
    try {
      await removePushSubscription();
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Si el servidor no responde, igual se sale: la cookie vencida se ignora.
    }
    router.replace('/');
    router.refresh();
  };
  return { logout, leaving };
}
