'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { Icon } from '@/components/icons';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api-client';
import { removePushSubscription } from '@/lib/push-client';

// Botón "Mi perfil" del encabezado con avatar y menú desplegable (Editar perfil · Cerrar sesión).
// Se abre al pasar el mouse (computadoras) o al tocar/hacer clic (teléfonos y teclado).
export function ProfileMenu({ name }: { name: string }) {
  const router = useRouter();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cierra al hacer clic afuera o con Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // Hover sólo con mouse: en pantallas táctiles el menú se abre con el toque.
  const onEnter = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const onLeave = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    closeTimer.current = setTimeout(() => setOpen(false), 180);
  };

  const logout = async () => {
    setLeaving(true);
    try {
      await removePushSubscription();
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // Si el servidor no responde, igual se sale: la cookie vencida se ignora.
    }
    setOpen(false);
    router.replace('/ingresar');
    router.refresh();
  };

  const itemClass =
    'flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-text hover:bg-primary-light focus-visible:bg-primary-light';

  return (
    <div ref={rootRef} className="relative" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold text-primary hover:bg-primary-light">
        <span className="grid size-8 place-items-center rounded-full bg-primary-light text-primary" aria-hidden="true">
          <Icon name="user" width={18} height={18} />
        </span>
        Mi perfil
        <Icon name="chevron" width={16} height={16} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Opciones de perfil"
          className="absolute right-0 top-full z-40 mt-1 w-64 overflow-hidden rounded-card border border-border bg-surface shadow-lg">
          <p className="truncate border-b border-border px-4 py-3 text-xs text-muted">
            Sesión iniciada como <span className="font-semibold text-text">{name}</span>
          </p>
          <Link href="/perfil" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
            <Icon name="edit" width={18} height={18} /> Editar perfil
          </Link>
          <button type="button" role="menuitem" className={`${itemClass} text-danger`} onClick={logout} disabled={leaving}>
            {leaving ? <Spinner /> : <Icon name="logout" width={18} height={18} />} Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}
