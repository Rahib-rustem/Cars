import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ReportListingButton } from './ReportListingButton';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const authState: { isAuthenticated: boolean } = { isAuthenticated: true };
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: authState.isAuthenticated, login: vi.fn() }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));
import { apiClient } from '@/shared/libs/api';

function renderButton() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ReportListingButton carId={42} />
    </I18nProvider>,
  );
}

describe('ReportListingButton', () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    vi.mocked(apiClient.get).mockReset().mockResolvedValue({ data: { reported: false } } as never);
  });

  it('shows the report action when the signed-in user has not reported this listing', async () => {
    renderButton();
    await waitFor(() =>
      expect(apiClient.get).toHaveBeenCalledWith('/cars/42/reports/me'),
    );
    expect(screen.getByRole('button', { name: az['listing.report.action'] })).toBeInTheDocument();
  });

  it('keeps the "Elanı şikayət et" label visible but turns the flag red and inert when already reported', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { reported: true } } as never);
    renderButton();

    const indicator = await screen.findByTitle(az['listing.report.alreadyReported']);
    expect(indicator).toBeInTheDocument();
    expect(indicator.tagName).toBe('SPAN');
    expect(indicator.className).toContain('cursor-default');
    // The label stays put — only the flag itself signals the state change.
    expect(indicator).toHaveTextContent(az['listing.report.action']);
    // "Already reported" is a hover tooltip only, never permanent page text.
    expect(screen.queryByText(az['listing.report.alreadyReported'])).not.toBeInTheDocument();
    // No longer a clickable button — same label, but inert.
    expect(screen.queryByRole('button', { name: az['listing.report.action'] })).not.toBeInTheDocument();
  });

  it('does not check reported-state for an anonymous visitor', () => {
    authState.isAuthenticated = false;
    renderButton();

    expect(apiClient.get).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: az['listing.report.action'] })).toBeInTheDocument();
  });

  it('switches to the "already reported" state once the modal reports successfully', async () => {
    const user = userEvent.setup();
    renderButton();
    await waitFor(() => expect(apiClient.get).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: az['listing.report.action'] }));
    await user.selectOptions(
      await screen.findByLabelText(new RegExp(az['listing.report.reasonLabel'])),
      'SPAM',
    );
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} } as never);
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() =>
      expect(screen.getByTitle(az['listing.report.alreadyReported'])).toBeInTheDocument(),
    );
  });
});
