import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TruncatedText } from './TruncatedText';

function mockOverflow(truncated: boolean) {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(truncated ? 200 : 80);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(80);
}

afterEach(() => {
  vi.restoreAllMocks();
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
});

describe('TruncatedText', () => {
  it('renders inert text when the value fits', () => {
    mockOverflow(false);
    render(<TruncatedText text="Bakı" expandLabel="Show full value" />);
    expect(screen.getByText('Bakı')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('opens a tooltip with the full value on click when truncated', async () => {
    mockOverflow(true);
    const user = userEvent.setup();
    render(
      <TruncatedText text="Offroader / SUV, uzun kuzov" expandLabel="Show full value" />,
    );

    await user.click(screen.getByRole('button', { name: 'Show full value' }));
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Offroader / SUV, uzun kuzov');
    expect(tooltip.className).toContain('w-max');

    await user.click(screen.getByRole('button', { name: 'Show full value' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('flips the tooltip when it would overflow the viewport', async () => {
    mockOverflow(true);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      x: 300,
      y: 0,
      width: 200,
      height: 24,
      top: 0,
      right: 500,
      bottom: 24,
      left: 300,
      toJSON: () => ({}),
    });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });

    const user = userEvent.setup();
    render(<TruncatedText text="Offroader / SUV, uzun kuzov" expandLabel="Show full value" />);

    await user.click(screen.getByRole('button', { name: 'Show full value' }));
    expect(screen.getByRole('tooltip').className).toMatch(/right-0/);
  });

  it('closes the tooltip on Escape', async () => {
    mockOverflow(true);
    const user = userEvent.setup();
    render(<TruncatedText text="Very long specification value" expandLabel="Show full value" />);

    await user.click(screen.getByRole('button', { name: 'Show full value' }));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
