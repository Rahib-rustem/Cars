import { render } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, beforeAll, afterAll } from 'vitest';
import AuthLayout from './layout';

const { getRedirect } = vi.hoisted(() => ({ getRedirect: vi.fn() }));

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({ get: getRedirect }),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/shared/contexts/I18nContext', () => ({
  useI18n: () => ({ t: (key: string) => key, locale: 'az' }),
}));

let mockUser: { role: string } | null = null;
let mockIsLoading = false;
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, isLoading: mockIsLoading }),
}));

/**
 * Regression test for the redirect race this session hit live: BuyerLoginForm's onSuccess
 * already does window.location.assign(redirectTo) using the ?redirect= param, but this
 * layout used to compute its own destination from a hardcoded role check — the moment
 * `user` became truthy after OTP verification, BOTH navigations fired, and this layout's
 * window.location.replace('/') consistently won the race, silently discarding wherever the
 * user actually meant to land (e.g. /account/inquiries after tapping the bottom nav's
 * Mesajlar tab while signed out). Fixed by having both read the same ?redirect= via
 * useLoginRedirect instead of this layout picking its own default.
 */
describe('AuthLayout redirect-away-when-authenticated', () => {
  // jsdom's window.location.replace isn't configurable enough for vi.spyOn — swap the whole
  // object out instead, same workaround this repo doesn't have precedent for yet but is the
  // standard fix for "Cannot redefine property: replace".
  const replaceSpy = vi.fn();
  const originalLocation = window.location;

  beforeAll(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, replace: replaceSpy },
    });
  });

  afterAll(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  beforeEach(() => {
    getRedirect.mockReset();
    mockUser = null;
    mockIsLoading = false;
    replaceSpy.mockReset();
  });

  it('sends an already-authenticated buyer to the ?redirect= target, not always home', () => {
    getRedirect.mockReturnValue('/account/inquiries');
    mockUser = { role: 'BUYER' };

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).toHaveBeenCalledWith('/account/inquiries');
  });

  it('falls back to home for a buyer with no ?redirect= param', () => {
    getRedirect.mockReturnValue(null);
    mockUser = { role: 'BUYER' };

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).toHaveBeenCalledWith('/');
  });

  it('falls back to /dashboard for a dealer with no ?redirect= param', () => {
    getRedirect.mockReturnValue(null);
    mockUser = { role: 'DEALER' };

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).toHaveBeenCalledWith('/dashboard');
  });

  it('rejects an unsafe redirect target and falls back instead of leaving the site', () => {
    getRedirect.mockReturnValue('https://evil.example/steal');
    mockUser = { role: 'BUYER' };

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).toHaveBeenCalledWith('/');
  });

  it('does not redirect while still anonymous', () => {
    getRedirect.mockReturnValue('/account/inquiries');
    mockUser = null;

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).not.toHaveBeenCalled();
  });

  it('does not redirect while auth state is still loading', () => {
    getRedirect.mockReturnValue('/account/inquiries');
    mockUser = null;
    mockIsLoading = true;

    render(<AuthLayout>{null}</AuthLayout>);

    expect(replaceSpy).not.toHaveBeenCalled();
  });
});
