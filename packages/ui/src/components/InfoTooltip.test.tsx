import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { InfoTooltip } from './InfoTooltip';

describe('InfoTooltip', () => {
  it('renders the hint text as an accessible tooltip and a labelled trigger', () => {
    render(<InfoTooltip text="Buyers see this number" />);

    expect(screen.getByRole('button', { name: 'Buyers see this number' })).toBeInTheDocument();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Buyers see this number');
  });

  it('toggles open on tap (for touch, where hover does not exist)', async () => {
    const user = userEvent.setup();
    render(<InfoTooltip text="Details" />);
    const trigger = screen.getByRole('button');

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });
});
