import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { InquiryChatPanel } from './InquiryChatPanel';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

const panelProps = {
  viewer: 'BUYER' as const,
  counterpartName: 'Əli',
  counterpartRole: '',
  messages: [],
  draft: '',
  onDraftChange: vi.fn(),
  onSend: vi.fn(),
};

function renderPanel(props: Partial<React.ComponentProps<typeof InquiryChatPanel>> = {}) {
  return render(
    <I18nProvider initialDictionary={az}>
      <InquiryChatPanel {...panelProps} {...props} />
    </I18nProvider>,
  );
}

describe('InquiryChatPanel', () => {
  it('does not show a close control when onClose is omitted', () => {
    renderPanel();
    expect(screen.queryByRole('button', { name: az['action.close'] })).not.toBeInTheDocument();
  });

  it('calls onClose when the close button is pressed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPanel({ onClose });

    await user.click(screen.getByRole('button', { name: az['action.close'] }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses Zəng et on mobile and Nömrəni göstər on desktop before the number is revealed', () => {
    renderPanel({
      phone: '+994 •••••• 834',
      onRevealPhone: vi.fn(),
      phoneRevealed: false,
    });
    expect(screen.getByRole('button', { name: az['car.contact.call'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.contact.showPhone'] })).toBeInTheDocument();
  });

  it('reveals then dials when mobile Zəng et is pressed', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: 'http://localhost/' },
    });
    const onRevealPhone = vi.fn().mockResolvedValue('+994551112233');
    renderPanel({
      phone: '+994 •••••• 834',
      onRevealPhone,
      phoneRevealed: false,
    });

    await user.click(screen.getByRole('button', { name: az['car.contact.call'] }));
    expect(onRevealPhone).toHaveBeenCalledTimes(1);
  });

  it('uses a compact empty state on the listing card variant', () => {
    renderPanel({ emptyHint: az['inquiry.startHint'], variant: 'card', onClose: vi.fn() });

    expect(screen.queryByText(az['inquiry.startTitle'])).not.toBeInTheDocument();
    expect(screen.getByText(az['inquiry.startHint'])).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['car.contact.call'] })).not.toBeInTheDocument();
  });

  it('keeps the full empty state on the inbox page variant', () => {
    renderPanel({ emptyHint: az['inquiry.startHint'], variant: 'page' });

    expect(screen.getByText(az['inquiry.startTitle'])).toBeInTheDocument();
    expect(screen.getByText(az['inquiry.startHint'])).toBeInTheDocument();
  });

  it('shows the official seal only when the listing dealer is official', () => {
    renderPanel({ isOfficial: true });
    expect(screen.getByLabelText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
  });

  it('hides the official seal for a regular salon or private seller', () => {
    renderPanel({ isOfficial: false, dealerSlug: 'salon' });
    expect(screen.queryByLabelText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
  });
});
