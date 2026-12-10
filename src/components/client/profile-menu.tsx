'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

import { Icon } from '@/components/icons';
import { Spinner } from '@/components/ui';
import { useLogout } from '@/lib/use-logout';

// Botón "Mi perfil" de la barra superior, con avatar y menú desplegable (Editar perfil · Cerrar sesión).
// Se abre al pasar el mouse (computadoras) o al tocar/hacer clic (teléfonos y teclado).
export function ProfileMenu({ name }: { name: string }) {
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const { logout, leaving } = useLogout();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Si el menú ya se abrió al pasar el mouse, el clic no debe cerrarlo (antes lo alternaba y se cerraba).
  const openedByHover = useRef(false);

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

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Hover sólo con mouse: en pantallas táctiles el menú se abre con el toque.
  const onEnter = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (!open) openedByHover.current = true;
    setOpen(true);
  };
  const onLeave = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    closeTimer.current = setTimeout(() => {
      openedByHover.current = false;
      setOpen(false);
    }, 180);
  };

  const itemClass = 'flex w-full items-center gap-3 px-4 py-3 text-left text-[13px] font-semibold text-text hover:bg-[#f1f1f1] focus-visible:bg-[#f1f1f1]';

  return (
    <div ref={rootRef} className="relative" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (openedByHover.current) {
            openedByHover.current = false;
            setOpen(true);
            return;
          }
          setOpen((value) => !value);
        }}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] font-bold text-text hover:bg-[#f1f1f1]">
        <span className="grid size-9 place-items-center rounded-full bg-[#e8e8e8] text-[#4d4d4d]" aria-hidden="true">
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
          className="absolute right-0 top-full z-40 mt-1 w-64 overflow-hidden rounded-[14px] border border-[#e2e2e2] bg-white shadow-[0_12px_40px_#26262624]">
          <p className="truncate border-b border-[#efefef] px-4 py-3 text-xs text-muted">
            Sesión iniciada como <span className="font-bold text-text">{name}</span>
          </p>
          <Link href="/perfil" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
            <Icon name="edit" width={18} height={18} /> Editar perfil
          </Link>
          <button type="button" role="menuitem" className={itemClass} onClick={logout} disabled={leaving}>
            {leaving ? <Spinner /> : <Icon name="logout" width={18} height={18} />} Cerrar sesión
          </button>
        </div>
      ) : null}
    </div>
  );
}
