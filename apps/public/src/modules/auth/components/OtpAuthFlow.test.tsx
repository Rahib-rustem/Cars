import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';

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

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@cars/shared/product');
  vi.resetModules();
});

// The flag and the bot username are read when the module loads, so every case loads a fresh copy
// of the component — and of the i18n context with it, or the provider and the hook would come
// from two different module instances.
async function reachCodeStep(telegramEnabled: boolean) {
  vi.doMock('@cars/shared/product', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@cars/shared/product')>()),
    PUBLIC_TELEGRAM_ENABLED: telegramEnabled,
  }));
  const { OtpAuthFlow } = await import('./OtpAuthFlow');
  const { I18nProvider } = await import('@/shared/contexts/I18nContext');
  render(
    <I18nProvider initialDictionary={az}>
      <OtpAuthFlow onSuccess={vi.fn()} />
    </I18nProvider>,
  );
  fireEvent.change(screen.getByLabelText(az['auth.phone']), { target: { value: '501234567' } });
  fireEvent.click(screen.getByRole('button', { name: az['auth.otp.send'] }));
  await waitFor(() => expect(screen.getByText(az['auth.otp.change.phone'])).toBeInTheDocument());
}

// Off 2026-10-24 → back on 2026-11-09 (owner).
describe('OtpAuthFlow — Telegram fallback link', () => {
  it('offers the bot link on the code step when a bot username is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_TELEGRAM_BOT_USERNAME', 'avtoline_bot');
    await reachCodeStep(true);

    expect(screen.getByText(az['auth.otp.telegramFallback.link'])).toBeInTheDocument();
    const link = document.querySelector('a[href*="t.me"]');
    expect(link?.getAttribute('href')).toBe('https://t.me/avtoline_bot?start=otp');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('offers no link when no bot username is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_TELEGRAM_BOT_USERNAME', '');
    await reachCodeStep(true);

    expect(screen.queryByText(az['auth.otp.telegramFallback.link'])).toBeNull();
    expect(document.querySelector('a[href*="t.me"]')).toBeNull();
  });

  it('offers no link while Telegram is switched off, even with a bot username', async () => {
    vi.stubEnv('NEXT_PUBLIC_TELEGRAM_BOT_USERNAME', 'avtoline_bot');
    await reachCodeStep(false);

    expect(screen.queryByText(az['auth.otp.telegramFallback.link'])).toBeNull();
    expect(document.querySelector('a[href*="t.me"]')).toBeNull();
  });
});
