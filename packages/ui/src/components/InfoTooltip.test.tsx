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

  it('renders structured content with an explicit accessible name', () => {
    render(
      <InfoTooltip
        label="Breakdown"
        text={
          <dl>
            <dt>VAT</dt>
            <dd>6 233,40 AZN</dd>
          </dl>
        }
        bubbleClassName="w-80"
      />,
    );

    expect(screen.getByRole('button', { name: 'Breakdown' })).toBeInTheDocument();
    const bubble = screen.getByRole('tooltip');
    expect(bubble).toHaveTextContent('VAT');
    expect(bubble).toHaveTextContent('6 233,40 AZN');
    expect(bubble.className).toContain('w-80');
  });

  it('accepts a custom trigger icon and can open upward', () => {
    render(
      <InfoTooltip
        text="Customs on top of the price"
        icon={<svg data-testid="custom-icon" />}
        triggerClassName="text-amber-700"
        side="top"
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Customs on top of the price' });
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    expect(trigger.className).toContain('text-amber-700');
    const bubble = screen.getByRole('tooltip');
    expect(bubble.className).toContain('bottom-6');
    expect(bubble.className).not.toContain('top-6');
  });

  it('portal mode: bubble lives in document.body so an overflow-hidden parent cannot clip it', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <div style={{ overflow: 'hidden' }}>
        <InfoTooltip text="Full breakdown" portal />
      </div>,
    );
    const bubble = screen.getByRole('tooltip');
    expect(container.contains(bubble)).toBe(false);
    expect(document.body.contains(bubble)).toBe(true);
    expect(bubble.style.position).toBe('fixed');
    expect(bubble).toHaveAttribute('data-visible', 'false');

    const trigger = screen.getByRole('button', { name: 'Full breakdown' });
    await user.hover(trigger);
    expect(bubble).toHaveAttribute('data-visible', 'true');
    await user.unhover(trigger);
    expect(bubble).toHaveAttribute('data-visible', 'false');

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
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
