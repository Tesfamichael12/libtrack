import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from './ui';

describe('StatusBadge', () => {
  it('renders an uppercase status label', () => {
    render(<StatusBadge status="CHECKED_OUT" />);
    expect(screen.getByText('CHECKED OUT')).toBeTruthy();
  });
});
