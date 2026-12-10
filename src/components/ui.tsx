// Componentes compartidos (equivalentes a components/ui.tsx de la app móvil). Sin estado: sirven en Server y Client Components.
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function Card({ children, className, href, label }: { children: ReactNode; className?: string; href?: string; label?: string }) {
  const classes = cx('block rounded-card border border-border bg-surface p-[21px] space-y-2 max-sm:p-[15px]', className);
  if (href) {
    return (
      <Link href={href} aria-label={label} className={cx(classes, 'transition hover:border-[#828282]')}>
        {children}
      </Link>
    );
  }
  return <div className={classes}>{children}</div>;
}

// Título de página de la maqueta v7: sobretítulo en mayúsculas espaciadas y título grande.
export function PageTitle({ children, subtitle, overline = 'Mi TTL' }: { children: ReactNode; subtitle?: ReactNode; overline?: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted">{overline}</p>
      <h1 className="text-[clamp(2rem,4vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.065em] text-text">{children}</h1>
      {subtitle ? <p className="max-w-2xl text-[14px] leading-[1.55] text-muted">{subtitle}</p> : null}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 text-[1.35rem] font-bold tracking-[-0.04em] text-text">{children}</h2>;
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[14px] leading-[1.55] text-muted', className)}>{children}</p>;
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

// Botones de la maqueta v7 (.pt-btn): negro, blanco con borde, gris pálido.
const variants: Record<Variant, string> = {
  primary: 'border-transparent bg-[#111] text-white hover:bg-[#353535]',
  secondary: 'border-[#dcdcdc] bg-white text-[#111] hover:bg-[#f1f1f1]',
  danger: 'border-[#aaa] bg-white text-danger hover:bg-[#f7eceb]',
  ghost: 'border-transparent bg-[#f1f1f1] text-[#111] hover:bg-[#e6e6e6]',
};

const buttonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] border px-[14px] text-[13px] font-bold transition disabled:cursor-default disabled:opacity-55';

export function Button({
  variant = 'primary',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ComponentProps<'button'> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(buttonBase, variants[variant], className)}>
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={cx(buttonBase, variants[variant], className)} />;
}

export function Spinner() {
  return <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />;
}

export function ChipLink({ href, selected, children }: { href: string; selected: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={selected ? 'page' : undefined}
      className={cx(
        'whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-bold',
        selected ? 'border-[#111] bg-[#111] text-white' : 'border-[#dcdcdc] bg-white text-text hover:bg-[#f1f1f1]',
      )}>
      {children}
    </Link>
  );
}

export function Chip({ selected, children, ...props }: ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={cx(
        'whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-bold',
        selected ? 'border-[#111] bg-[#111] text-white' : 'border-[#dcdcdc] bg-white text-text hover:bg-[#f1f1f1]',
      )}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'danger' }) {
  // Etiquetas de estado de la maqueta (.pt-status), monocromáticas.
  const tones = {
    neutral: 'bg-[#ececec] text-[#5c5c5c]',
    success: 'bg-[#111] text-white',
    warning: 'border border-dashed border-[#8a8a8a] bg-[#f4f4f4] text-[#555]',
    danger: 'border border-[#aaa] bg-white text-danger',
  };
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-[9px] py-1 text-[11px] font-bold', tones[tone])}>{children}</span>;
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 rounded-card border border-dashed border-[#cfcfcf] bg-white p-6 text-center">
      <p className="font-semibold text-text">{title}</p>
      {text ? <Muted>{text}</Muted> : null}
      {children}
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'ok' | 'error' | 'info'; children: ReactNode }) {
  // Avisos con el estilo de .pt-note de la maqueta.
  const tones = {
    ok: 'border-[#d5d5d5] bg-[#ececec] text-[#252525]',
    error: 'border-danger/30 bg-[#fbeeed] text-danger',
    info: 'border-transparent bg-[#ececec] text-[#5c5c5c]',
  };
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cx('rounded-[10px] border px-[15px] py-3 text-[13px] font-medium', tones[kind])}>
      {children}
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  multiline,
  id,
  ...props
}: (ComponentProps<'input'> & ComponentProps<'textarea'>) & { label: string; error?: string | null; hint?: ReactNode; multiline?: boolean }) {
  const fieldId = id ?? `f-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const describedBy = error || hint ? `${fieldId}-help` : undefined;
  const classes = cx(
    'w-full rounded-[10px] border bg-white px-3 text-[15px] text-[#323232] placeholder:text-[#9a9a9a]',
    error ? 'border-danger' : 'border-[#dfdfdf]',
    multiline ? 'min-h-32 py-2.5' : 'min-h-11',
  );
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-[12px] font-bold text-text">
        {label}
      </label>
      {multiline ? (
        <textarea id={fieldId} aria-invalid={!!error} aria-describedby={describedBy} className={classes} {...(props as ComponentProps<'textarea'>)} />
      ) : (
        <input id={fieldId} aria-invalid={!!error} aria-describedby={describedBy} className={classes} {...(props as ComponentProps<'input'>)} />
      )}
      {error ? (
        <p id={describedBy} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={describedBy} className="text-[12px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Select({
  label,
  options,
  id,
  ...props
}: ComponentProps<'select'> & { label: string; options: { value: string; label: string }[] }) {
  const fieldId = id ?? `s-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-[12px] font-bold text-text">
        {label}
      </label>
      <select id={fieldId} className="min-h-11 w-full rounded-[10px] border border-[#dfdfdf] bg-white px-3 text-[15px] text-[#323232]" {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
      <span className="space-y-0.5">
        <span className="block text-[14px] font-semibold text-text">{label}</span>
        {description ? <span className="block text-[13px] text-muted">{description}</span> : null}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="h-7 w-12 rounded-full bg-[#d5d5d5] transition peer-checked:bg-[#111] peer-focus-visible:outline-3 peer-focus-visible:outline-[#8a8a8a] peer-disabled:opacity-50" />
        <span className="absolute left-1 top-1 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function Forbidden() {
  return (
    <EmptyState
      title="No tenés acceso a esta sección"
      text="Tu cuenta no tiene el rol necesario. Si creés que es un error, hablá con un administrador."
    />
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center rounded-[9px] border border-[#dcdcdc] bg-white px-3 py-2 text-[13px] font-bold text-[#111] hover:bg-[#f1f1f1]">
      ← {children}
    </Link>
  );
}
