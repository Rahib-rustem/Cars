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

function renderModal(onReported = vi.fn()) {
  return render(
    <I18nProvider initialDictionary={az}>
      <ReportListingModal open onClose={vi.fn()} carId={42} onReported={onReported} />
    </I18nProvider>,
  );
}

// RegExp, not the exact string — FloatingLabelSelect appends a required-field "*" to the
// label's accessible name, which would break an exact-string match here.
async function pickReason(user: ReturnType<typeof userEvent.setup>, reason: string) {
  await user.selectOptions(
    await screen.findByLabelText(new RegExp(az['listing.report.reasonLabel'])),
    reason,
  );
}

describe('ReportListingModal', () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    vi.mocked(apiClient.post).mockReset().mockResolvedValue({ data: {} } as never);
    login.mockReset();
  });

  it('keeps submit disabled until a reason is picked', async () => {
    renderModal();
    const submit = screen.getByRole('button', { name: az['listing.report.submit'] });
    expect(submit).toBeDisabled();
  });

  it('a canned reason needs no message — submit enables right away', async () => {
    const user = userEvent.setup();
    renderModal();
    await pickReason(user, 'ALREADY_SOLD');

    expect(screen.getByRole('button', { name: az['listing.report.submit'] })).toBeEnabled();
  });

  it('OTHER requires a non-blank message before submit enables', async () => {
    const user = userEvent.setup();
    renderModal();
    await pickReason(user, 'OTHER');
    const submit = screen.getByRole('button', { name: az['listing.report.submit'] });
    expect(submit).toBeDisabled();

    await user.type(screen.getByRole('textbox'), '   ');
    expect(submit).toBeDisabled();

    await user.type(screen.getByRole('textbox'), 'Saxta elan');
    expect(submit).toBeEnabled();
  });

  it('submits a canned reason with no message for a signed-in user, and calls onReported', async () => {
    const onReported = vi.fn();
    const user = userEvent.setup();
    renderModal(onReported);
    await pickReason(user, 'FRAUD');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/cars/42/reports', { reason: 'FRAUD' }),
    );
    expect(await screen.findByText(az['listing.report.successHint'])).toBeInTheDocument();
    expect(onReported).toHaveBeenCalled();
  });

  it('submits OTHER with the trimmed message', async () => {
    const user = userEvent.setup();
    renderModal();
    await pickReason(user, 'OTHER');
    await user.type(screen.getByRole('textbox'), '  Saxta qiymət, əlaqə nömrəsi işləmir  ');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/cars/42/reports', {
        reason: 'OTHER',
        message: 'Saxta qiymət, əlaqə nömrəsi işləmir',
      }),
    );
  });

  it('routes an anonymous reporter through OTP, then submits once verified', async () => {
    authState.isAuthenticated = false;
    const user = userEvent.setup();
    renderModal();
    await pickReason(user, 'DUPLICATE_LISTING');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    // No premature POST — the auth step is shown first.
    expect(apiClient.post).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'mock-verify' }));

    expect(login).toHaveBeenCalledWith({ userId: 7 });
    await waitFor(() =>
      expect(apiClient.post).toHaveBeenCalledWith('/cars/42/reports', { reason: 'DUPLICATE_LISTING' }),
    );
  });

  it('keeps the picked reason and surfaces the real error when the API fails', async () => {
    vi.mocked(apiClient.post).mockRejectedValueOnce(
      Object.assign(new Error('boom'), {
        response: { data: { code: 'listing_report.already_reported' } },
      }),
    );
    const user = userEvent.setup();
    renderModal();
    await pickReason(user, 'SPAM');
    await user.click(screen.getByRole('button', { name: az['listing.report.submit'] }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
    expect(screen.getByText(az['error.listing_report.already_reported'])).toBeInTheDocument();
    // Still on the write step with the pick intact — not a dead-end.
    expect(screen.getByLabelText(new RegExp(az['listing.report.reasonLabel']))).toHaveValue('SPAM');
  });
});
