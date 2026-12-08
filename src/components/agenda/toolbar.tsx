import Link from 'next/link';

import { Icon } from '@/components/icons';
import { monthTitle, shift, todayCordoba, weekTitle, type View } from '@/lib/calendar';
import type { EventKind } from '@/lib/types';

import { agendaHref } from './shared';

const VIEWS: { value: View; label: string }[] = [
  { value: 'mes', label: 'Mes' },
  { value: 'semana', label: 'Semana' },
  { value: 'lista', label: 'Lista' },
];

// Barra superior al estilo Google Calendar: Hoy · ‹ › · título del período · selector de vista.
export function Toolbar({ view, day, kinds }: { view: View; day: string; kinds: EventKind[] }) {
  const state = { view, day, kinds };
  const title = view === 'semana' ? weekTitle(day) : monthTitle(day);
  const unit = view === 'semana' ? 'semana' : 'mes';
  const iconLink = 'grid size-10 place-items-center rounded-full text-muted hover:bg-primary-light hover:text-text';

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <Link
        href={agendaHref(state, { day: todayCordoba() })}
        className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-text hover:bg-primary-light">
        Hoy
      </Link>
      <div className="flex items-center">
        <Link href={agendaHref(state, { day: shift(view, day, -1) })} className={iconLink} aria-label={`${unit === 'semana' ? 'Semana' : 'Mes'} anterior`}>
          <Icon name="back" width={20} height={20} />
        </Link>
        <Link href={agendaHref(state, { day: shift(view, day, 1) })} className={iconLink} aria-label={`${unit === 'semana' ? 'Semana' : 'Mes'} siguiente`}>
          <Icon name="next" width={20} height={20} />
        </Link>
      </div>
      <h1 className="mr-auto text-xl font-normal text-text first-letter:uppercase sm:text-2xl">{title}</h1>
      <nav aria-label="Vista" className="flex rounded-full border border-border bg-surface p-0.5">
        {VIEWS.map((option) => (
          <Link
            key={option.value}
            href={agendaHref(state, { view: option.value })}
            aria-current={view === option.value ? 'page' : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${
              view === option.value ? 'bg-primary-light text-primary' : 'text-muted hover:text-text'
            }`}>
            {option.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
