'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { errorMessage } from '@/lib/api-client';

export type NoticeState = { kind: 'ok' | 'error'; text: string } | null;

// Ejecuta una acción del panel, muestra el resultado y vuelve a cargar los datos del servidor.
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);

  const run = async (work: () => Promise<unknown>, success?: string): Promise<boolean> => {
    setBusy(true);
    setNotice(null);
    try {
      await work();
      if (success) setNotice({ kind: 'ok', text: success });
      router.refresh();
      return true;
    } catch (error) {
      setNotice({ kind: 'error', text: errorMessage(error) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, notice, setNotice, run, router };
}
