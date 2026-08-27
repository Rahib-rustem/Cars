import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ContactSellerSection } from './ContactSellerSection';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    authHint: false,
    login: vi.fn(),
  }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: {
    get: vi.fn().mockResolvedValue({ status: 204, data: null }),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

function renderSection() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ContactSellerSection listingId={10679} sellerName="Əli" />
    </I18nProvider>,
  );
}

describe('ContactSellerSection', () => {
  it('lets the buyer close the message composer and return to the Mesaj button', async () => {
    const user = userEvent.setup();
    renderSection();

    const openButtons = screen.getAllByRole('button', { name: az['inquiry.message'] });
    expect(openButtons.length).toBeGreaterThan(0);
    await user.click(openButtons[0]);

    expect(screen.getByRole('button', { name: az['action.close'] })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: az['action.close'] }));

    expect(screen.queryByRole('button', { name: az['action.close'] })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: az['inquiry.message'] }).length).toBeGreaterThan(0);
  });
});
