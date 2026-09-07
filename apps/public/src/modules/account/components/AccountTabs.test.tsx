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

describe('AccountTabs', () => {
  it('renders the three account tabs — no business entry (it moved to the Avto xidmətlər banner)', () => {
    render(
      <I18nProvider initialDictionary={az}>
        <AccountTabs />
      </I18nProvider>,
    );

    expect(screen.getByRole('link', { name: new RegExp(az['account.myListings']) })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(az['favorites.title']) })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(az['account.personalInfo']) })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Biznes/ })).not.toBeInTheDocument();
  });
});
