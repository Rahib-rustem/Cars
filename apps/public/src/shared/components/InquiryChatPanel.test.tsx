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
});
