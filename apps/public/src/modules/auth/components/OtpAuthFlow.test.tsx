import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('../services/authApi', () => ({
  authApi: {
    // a real (non-dev) backend: no code echoed back
    sendOtp: vi.fn().mockResolvedValue({ data: {} }),
    verifyOtp: vi.fn(),
  },
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider initialDictionary={az}>{children}</I18nProvider>
);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('OtpAuthFlow — Telegram switched off (2026-10-24)', () => {
  it('offers no Telegram link on the code step, even with a bot username configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_TELEGRAM_BOT_USERNAME', 'avtoline_bot');
    const { OtpAuthFlow } = await import('./OtpAuthFlow');

    render(<OtpAuthFlow onSuccess={vi.fn()} />, { wrapper });
    fireEvent.change(screen.getByLabelText(az['auth.phone']), { target: { value: '501234567' } });
    fireEvent.click(screen.getByRole('button', { name: az['auth.otp.send'] }));

    await waitFor(() => expect(screen.getByText(az['auth.otp.change.phone'])).toBeInTheDocument());
    expect(screen.queryByText(az['auth.otp.telegramFallback.link'])).toBeNull();
    expect(document.querySelector('a[href*="t.me"]')).toBeNull();
  });
});
