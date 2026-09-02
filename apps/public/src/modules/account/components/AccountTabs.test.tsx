import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { AccountTabs } from './AccountTabs';

vi.mock('next/navigation', () => ({
  usePathname: () => '/account',
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock('../contexts/InquiriesUnreadContext', () => ({
  useInquiriesUnread: () => ({ unreadCount: 0, refresh: vi.fn(), decrementLocal: vi.fn() }),
}));

vi.mock('../hooks/useBusinessTabAttention', () => ({
  useBusinessTabAttention: () => ({ showBadge: true, kind: 'pending' }),
}));

describe('AccountTabs', () => {
  it('shows an amber 1 on Biznes when a business application is pending', () => {
    render(
      <I18nProvider initialDictionary={az}>
        <AccountTabs />
      </I18nProvider>,
    );

    const tab = screen.getByRole('link', { name: /Biznes/ });
    expect(tab).toHaveAttribute('href', '/account/business');
    expect(screen.getByRole('status', { name: az['business.tab.pending'] })).toHaveTextContent('1');
  });
});
