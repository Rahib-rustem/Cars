import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingDetailActions } from './ListingDetailActions';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: false, login: vi.fn() }),
}));

vi.mock('@cars/ui/overlays', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
  // Closed by default in ReportListingButton — a stub is enough for this smoke test.
  Modal: () => null,
}));

describe('ListingDetailActions', () => {
  it('exposes the report action in the price card (share now lives on the photo)', () => {
    render(
      <I18nProvider initialDictionary={az}>
        <ListingDetailActions carId={42} />
      </I18nProvider>,
    );
    expect(
      screen.getByRole('button', { name: new RegExp(az['listing.report.action']) }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: new RegExp(az['share.listing']) }),
    ).not.toBeInTheDocument();
  });
});
