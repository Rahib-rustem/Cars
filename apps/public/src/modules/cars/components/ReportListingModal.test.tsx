import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ReportListingModal } from './ReportListingModal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const authState: { isAuthenticated: boolean } = { isAuthenticated: true };
const login = vi.fn();
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: authState.isAuthenticated, login }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { post: vi.fn() },
}));
import { apiClient } from '@/shared/libs/api';

// The OTP sub-flow has its own tests — here we only need a way to fire onSuccess.
vi.mock('@/modules/auth/components/OtpAuthFlow', () => ({
  OtpAuthFlow: ({ onSuccess }: { onSuccess: (r: unknown) => void }) => (
    <button type="button" onClick={() => onSuccess({ userId: 7 })}>
      mock-verify
    </button>
  ),
}));

function renderModal() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ReportListingModal open onClose={vi.fn()} carId={42} />
    </I18nProvider>,
  );
}

describe('ReportListingModal', () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    vi.mocked(apiClient.post).mockReset().mockResolvedValue({ data: {} } as never);
    login.mockReset();
  });

  it('keeps submit disabled for a blank or whitespace-only message', async () => {
    const user = userEvent.setup();
    renderModal();
    const submit = screen.getByRole('button', { name: az['listing.report.submit'] });
    expect(submit).toBeDisabled();
    await user.type(screen.getByRole('textbox'), '   ');
    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('submits directly for a signed-in user and shows the success step', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.type(screen.getByRole('textbox'), 'Saxta qiymət, əlaqə nömrəsi işləmir');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/cars/42/reports', {
        message: 'Saxta qiymət, əlaqə nömrəsi işləmir',
      }),
    );
    expect(await screen.findByText(az['listing.report.successHint'])).toBeInTheDocument();
  });

  it('routes an anonymous reporter through OTP, then submits once verified', async () => {
    authState.isAuthenticated = false;
    const user = userEvent.setup();
    renderModal();
    await user.type(screen.getByRole('textbox'), 'Bu elan qadağan olunmuş məzmundur');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    // No premature POST — the auth step is shown first.
    expect(apiClient.post).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'mock-verify' }));

    expect(login).toHaveBeenCalledWith({ userId: 7 });
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/cars/42/reports', {
        message: 'Bu elan qadağan olunmuş məzmundur',
      }),
    );
  });

  it('keeps the written message and surfaces the real error when the API fails', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(
      Object.assign(new Error('boom'), {
        response: { data: { message: 'error.rate_limited' } },
      }),
    );
    const user = userEvent.setup();
    renderModal();
    await user.type(screen.getByRole('textbox'), 'Dublikat elan');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    // Still on the write step with the text intact — not a dead-end.
    expect(screen.getByRole('textbox')).toHaveValue('Dublikat elan');
  });
});
