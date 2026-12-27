function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = toDate(value);
  if (!date) return value;
  return date
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .toUpperCase();
}

export function formatShortDate(value: string | null | undefined): string {
  return formatDate(value);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = toDate(value);
  if (!date) return value;
  return `${formatDate(value)} · ${date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  })} UTC`;
}

export function formatCurrency(amount: number): string {
  return `${Number(amount).toFixed(2)} ETB`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function statusTone(status: string): string {
  const normalized = status.toUpperCase();
  if (
    [
      'ACTIVE',
      'AVAILABLE',
      'APPROVED',
      'PAID',
      'SENT',
      'READ',
      'SUCCESS',
      'RETURNED',
      'ELIGIBLE',
    ].includes(normalized)
  ) {
    return 'bg-sage-wash text-success-pine';
  }
  if (
    [
      'PENDING',
      'RENEWED',
      'CHECKED_OUT',
      'READY',
      'DUE',
      'RESERVED',
    ].includes(normalized)
  ) {
    return 'bg-parchment-amber text-warning-ochre';
  }
  if (
    [
      'SUSPENDED',
      'EXPIRED',
      'OVERDUE',
      'LOST',
      'DAMAGED',
      'FAILED',
      'CANCELLED',
      'WAIVED',
      'INACTIVE',
    ].includes(normalized)
  ) {
    return 'bg-rose-paper text-danger-oxblood';
  }
  return 'border border-quiet-border bg-surface-container text-quiet-ink';
}

export function statusDotTone(status: string): string {
  const normalized = status.toUpperCase();
  if (
    [
      'ACTIVE',
      'AVAILABLE',
      'APPROVED',
      'PAID',
      'SENT',
      'READ',
      'SUCCESS',
      'RETURNED',
      'ELIGIBLE',
    ].includes(normalized)
  ) {
    return 'bg-success-pine';
  }
  if (['PENDING', 'RENEWED', 'CHECKED_OUT', 'READY', 'DUE', 'RESERVED'].includes(normalized)) {
    return 'bg-warning-ochre';
  }
  if (
    [
      'SUSPENDED',
      'EXPIRED',
      'OVERDUE',
      'LOST',
      'DAMAGED',
      'FAILED',
      'CANCELLED',
      'WAIVED',
      'INACTIVE',
    ].includes(normalized)
  ) {
    return 'bg-danger-oxblood';
  }
  return 'bg-quiet-ink';
}
