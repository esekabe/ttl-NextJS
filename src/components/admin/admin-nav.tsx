'use client';

import { usePathname } from 'next/navigation';

import { ChipLink } from '@/components/ui';

export function AdminNav({ sections }: { sections: { href: string; title: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones del panel" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {sections.map((section) => (
        <ChipLink
          key={section.href}
          href={section.href}
          selected={section.href === '/admin' ? pathname === '/admin' : pathname.startsWith(section.href)}>
          {section.title}
        </ChipLink>
      ))}
    </nav>
  );
}
