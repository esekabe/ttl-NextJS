'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Icon } from '@/components/icons';

// Búsqueda de prédicas: actualiza ?q= después de una pausa al escribir (el servidor filtra).
export function SermonSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get('q') ?? '';
  const [value, setValue] = useState(current);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (value.trim() === current) return;
      const next = new URLSearchParams(params.toString());
      if (value.trim()) next.set('q', value.trim());
      else next.delete('q');
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
  }, [value, current, params, pathname, router]);

  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Buscar por título, predicador o serie"
        aria-label="Buscar prédicas"
        className="min-h-12 w-full rounded-card border border-border bg-surface pl-10 pr-3 text-base placeholder:text-muted"
      />
    </div>
  );
}
