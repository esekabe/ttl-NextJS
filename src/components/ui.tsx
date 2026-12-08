// Componentes compartidos (equivalentes a components/ui.tsx de la app móvil). Sin estado: sirven en Server y Client Components.
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function Card({ children, className, href, label }: { children: ReactNode; className?: string; href?: string; label?: string }) {
  const classes = cx('block rounded-card border border-border bg-surface p-4 space-y-2', className);
  if (href) {
    return (
      <Link href={href} aria-label={label} className={cx(classes, 'transition hover:border-primary/40 hover:shadow-sm')}>
        {children}
      </Link>
    );
  }
  return <div className={classes}>{children}</div>;
}

export function PageTitle({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="space-y-1">
      <h1 className="text-2xl font-bold text-text">{children}</h1>
      {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 text-lg font-bold text-text">{children}</h2>;
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-sm leading-5 text-muted', className)}>{children}</p>;
}

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary/90',
  secondary: 'bg-primary-light text-primary hover:bg-primary-light/70',
  danger: 'bg-danger text-white hover:bg-danger/90',
  ghost: 'bg-transparent text-primary hover:bg-primary-light',
};

const buttonBase =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-card px-4 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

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
        'whitespace-nowrap rounded-full border px-3.5 py-2 text-sm',
        selected ? 'border-primary bg-primary font-semibold text-white' : 'border-border bg-surface text-text hover:border-primary/40',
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
        'whitespace-nowrap rounded-full border px-3.5 py-2 text-sm',
        selected ? 'border-primary bg-primary font-semibold text-white' : 'border-border bg-surface text-text hover:border-primary/40',
      )}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'danger' }) {
  const tones = {
    neutral: 'bg-primary-light text-text',
    success: 'bg-[#DDF5E6] text-success',
    warning: 'bg-[#FDF0D5] text-[#7a5200]',
    danger: 'bg-danger text-white',
  };
  return <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="space-y-2 rounded-card border border-dashed border-border p-6 text-center">
      <p className="font-semibold text-text">{title}</p>
      {text ? <Muted>{text}</Muted> : null}
      {children}
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'ok' | 'error' | 'info'; children: ReactNode }) {
  const tones = {
    ok: 'border-success/30 bg-[#ECFDF3] text-success',
    error: 'border-danger/30 bg-[#FEF3F2] text-danger',
    info: 'border-primary/20 bg-primary-light text-primary',
  };
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cx('rounded-card border px-4 py-3 text-sm', tones[kind])}>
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
    'w-full rounded-card border bg-surface px-3.5 text-base text-text placeholder:text-muted',
    error ? 'border-danger' : 'border-border',
    multiline ? 'min-h-36 py-3' : 'min-h-12',
  );
  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-semibold text-text">
        {label}
      </label>
      {multiline ? (
        <textarea id={fieldId} aria-invalid={!!error} aria-describedby={describedBy} className={classes} {...(props as ComponentProps<'textarea'>)} />
      ) : (
        <input id={fieldId} aria-invalid={!!error} aria-describedby={describedBy} className={classes} {...(props as ComponentProps<'input'>)} />
      )}
      {error ? (
        <p id={describedBy} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={describedBy} className="text-sm text-muted">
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
      <label htmlFor={fieldId} className="block text-sm font-semibold text-text">
        {label}
      </label>
      <select id={fieldId} className="min-h-12 w-full rounded-card border border-border bg-surface px-3 text-base" {...props}>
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
        <span className="block font-medium text-text">{label}</span>
        {description ? <span className="block text-sm text-muted">{description}</span> : null}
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
        <span className="h-7 w-12 rounded-full bg-border transition peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-accent peer-disabled:opacity-50" />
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
    <Link href={href} className="inline-block text-sm font-medium text-primary hover:underline">
      ← {children}
    </Link>
  );
}
