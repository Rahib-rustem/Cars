import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterPills } from './FilterPills';

const options = [
  { value: 'ALL', label: 'Hamısı' },
  { value: 'NEW', label: 'Yeni · 0' },
  { value: 'CONTACTED', label: 'Əlaqə saxlanıldı · 0' },
];

describe('FilterPills', () => {
  it('keeps one scrolling row on a phone and wraps from sm up (2026-11-23)', () => {
    render(<FilterPills options={options} value="ALL" onChange={() => {}} />);

    const group = screen.getByRole('group');
    expect(group).toHaveClass('overflow-x-auto', 'sm:flex-wrap');
    expect(group).not.toHaveClass('flex-wrap');
    for (const pill of screen.getAllByRole('button')) {
      expect(pill).toHaveClass('shrink-0', 'whitespace-nowrap');
    }
  });

  it('marks the selected pill and reports a change', async () => {
    const onChange = vi.fn();
    render(<FilterPills options={options} value="ALL" onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Hamısı' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Yeni · 0' }));
    expect(onChange).toHaveBeenCalledWith('NEW');
  });
});
