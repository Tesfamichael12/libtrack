import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate, initials, statusTone } from './format';

describe('format helpers', () => {
  it('formats currency and initials', () => {
    expect(formatCurrency(30)).toBe('30.00 ETB');
    expect(initials('Selamawit Bekele')).toBe('SB');
  });

  it('formats dates consistently in UTC', () => {
    expect(formatDate('2026-02-15T10:00:00.000Z')).toBe('15 FEB 2026');
    expect(formatDate('2026-02-15T10:00:00.000Z')).toContain('2026');
    expect(formatDate(null)).toBe('—');
  });

  it('maps status values to semantic tone classes', () => {
    expect(statusTone('ACTIVE')).toContain('sage-wash');
    expect(statusTone('PENDING')).toContain('parchment-amber');
    expect(statusTone('OVERDUE')).toContain('rose-paper');
    expect(statusTone('UNKNOWN')).toContain('surface-container');
  });
});
