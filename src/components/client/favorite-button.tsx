'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Icon } from '@/components/icons';
import { useSessionUser } from '@/components/session-context';
import { api, errorMessage } from '@/lib/api-client';

export function FavoriteButton({ sermonId, initial, size = 24 }: { sermonId: string; initial: boolean; size?: number }) {
  const user = useSessionUser();
  const router = useRouter();
  const [favorite, setFavorite] = useState(initial);
  const [busy, setBusy] = useState(false);

  const toggle = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      router.push(`/ingresar?next=/contenido/predicas/${sermonId}`);
      return;
    }
    setBusy(true);
    const next = !favorite;
    setFavorite(next);
    try {
      await api(`/sermons/${sermonId}/favorite`, { method: next ? 'POST' : 'DELETE' });
      router.refresh();
    } catch (error) {
      setFavorite(!next);
      window.alert(`No pudimos guardar el favorito. ${errorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorite}
      aria-label={favorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      className="grid size-11 shrink-0 place-items-center rounded-full text-accent hover:bg-primary-light">
      <Icon name="heart" filled={favorite} width={size} height={size} />
    </button>
  );
}
