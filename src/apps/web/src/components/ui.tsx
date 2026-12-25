'use client';

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { statusDotTone, statusTone } from '@/lib/format';

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  aside,
  actions,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  aside?: ReactNode;
  actions?: ReactNode;
}) {
  const right = aside ?? actions;
  return (
    <div className="flex flex-col gap-4 border-b border-quiet-border pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? (
          <div className="font-label-mono text-label-mono text-burnt-sienna">{eyebrow}</div>
        ) : null}
        <h1 className="mt-1.5 font-page-title text-page-title text-library-ink">{title}</h1>
        {subtitle ? (
          <p className="mt-1.5 max-w-2xl font-body-lg text-body-lg text-quiet-ink">{subtitle}</p>
        ) : null}
      </div>
      {right ? <div className="flex shrink-0 flex-wrap items-center gap-3">{right}</div> : null}
    </div>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-quiet-border bg-warm-surface ${className}`}>
      {children}
    </div>
  );
}

export function Button({
  className = '',
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-burnt-sienna text-warm-surface hover:bg-sienna-deep active:translate-y-px disabled:bg-quiet-border disabled:text-quiet-ink',
    secondary:
      'bg-warm-surface text-library-ink border border-strong-border hover:border-library-ink hover:bg-surface-container disabled:opacity-50',
    danger:
      'bg-rose-paper text-danger-oxblood border border-danger-oxblood/30 hover:bg-danger-oxblood hover:text-warm-surface disabled:opacity-50',
    ghost:
      'text-quiet-ink hover:text-burnt-sienna underline underline-offset-4 decoration-quiet-border hover:decoration-burnt-sienna disabled:opacity-50',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-[38px] px-3 py-1.5 text-[0.8125rem]',
    md: 'min-h-[44px] px-4 py-2 text-body',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-body font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burnt-sienna/40 focus-visible:ring-offset-2 focus-visible:ring-offset-reading-paper disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-label-mono text-label-mono text-quiet-ink">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block font-body text-xs text-quiet-ink">{hint}</span> : null}
    </label>
  );
}

const inputClass =
  'w-full rounded-xl border border-strong-border bg-pure-surface px-3.5 py-2.5 font-body text-body text-library-ink placeholder:text-quiet-ink/60 transition-colors duration-150 focus:border-burnt-sienna focus:outline-none focus:ring-2 focus:ring-burnt-sienna/20';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${props.className ?? ''}`} {...props} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${inputClass} ${props.className ?? ''}`} {...props} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${inputClass} ${props.className ?? ''}`} {...props} />;
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-label-mono text-label-mono ${statusTone(
        status,
      )}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${statusDotTone(status)}`} />
      {status.replaceAll('_', ' ')}
    </span>
  );
}

export function Alert({
  kind = 'error',
  children,
}: {
  kind?: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  const tones = {
    error: 'border-danger-oxblood/30 bg-rose-paper text-danger-oxblood',
    success: 'border-success-pine/30 bg-sage-wash text-success-pine',
    info: 'border-quiet-border bg-warm-surface text-quiet-ink',
  };
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`mb-4 rounded-xl border px-4 py-3 font-body text-body ${tones[kind]}`}
    >
      {children}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-strong-border bg-warm-surface px-6 py-12 text-center">
      <p className="font-section-title text-section-title text-library-ink">{title}</p>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md font-body text-body text-quiet-ink">{description}</p>
      ) : null}
    </div>
  );
}
