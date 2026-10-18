import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InfoPopover } from './InfoPopover';
import { InfoTooltip } from './InfoTooltip';

describe('InfoPopover', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  function renderPopover() {
    return render(
      <div style={{ overflow: 'hidden' }}>
        <InfoPopover label="Price details">
          <p>Customs ≈ 7 478,80 AZN</p>
          <InfoTooltip text="VAT 6 233,40" label="How is it calculated" portal />
        </InfoPopover>
      </div>,
    );
  }

  it('is closed until hovered; opens on hover into <body>, outside any clipping parent', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = renderPopover();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.hover(screen.getByRole('button', { name: 'Price details' }));
    const panel = screen.getByRole('dialog', { name: 'Price details' });
    expect(panel).toHaveTextContent('Customs ≈ 7 478,80 AZN');
    expect(container.contains(panel)).toBe(false);
    expect(panel.style.position).toBe('fixed');
  });

  it('stays open while the pointer moves from the trigger into the panel (nested hover works)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPopover();
    const trigger = screen.getByRole('button', { name: 'Price details' });
    await user.hover(trigger);
    const panel = screen.getByRole('dialog');

    fireEvent.mouseLeave(trigger);
    fireEvent.mouseEnter(panel);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Second-level hover inside the panel.
    const inner = screen.getByRole('button', { name: 'How is it calculated' });
    await user.hover(inner);
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveAttribute('data-visible', 'true');

    fireEvent.mouseLeave(panel);
    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('tap pins it open (touch); Escape and outside tap close it', async () => {
    renderPopover();
    const trigger = screen.getByRole('button', { name: 'Price details' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
