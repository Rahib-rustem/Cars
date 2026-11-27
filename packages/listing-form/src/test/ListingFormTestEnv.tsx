import { useMemo, type ReactNode } from 'react';
import { vi, type Mock } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { createT, type Locale, type TranslationDictionary } from '@cars/shared/i18n/runtime';
import { ListingFormEnvProvider, type ListingFormAuth, type ListingFormEnv } from '../env/ListingFormEnv';
import type { ListingFormHttp } from '../api/http';

/**
 * Test-only. The mock HTTP client every form test talks to — the env's default `http`. Replaces
 * the site's `vi.mock('@/shared/libs/api', …)`: tests program and assert `testHttp.post` exactly as
 * they did `apiClient.post`.
 *
 * @example
 * vi.mocked(testHttp.post).mockResolvedValue({ data: estimate });
 * expect(testHttp.post).toHaveBeenCalledWith('/customs/preview', expect.anything());
 */
export const testHttp = { get: vi.fn(), post: vi.fn() } as unknown as ListingFormHttp & { get: Mock; post: Mock };

/** A guest (no session) — what most form tests need; `auth` overrides it. */
const GUEST: ListingFormAuth = { user: null, isAuthenticated: false, isLoading: false, isSessionReady: false };

/**
 * Test-only. Renders form components the way an app does: inside `ListingFormEnvProvider`, with
 * real translations (same `createT` as the site's I18nProvider) and the mock client.
 *
 * @param props.dictionary - Translations to use (default `az`).
 * @param props.locale - Reported locale (default `'az'`).
 * @param props.http - Client override (default {@link testHttp}).
 * @param props.auth - Session fields to override on top of a guest.
 * @param props.renderSignIn - The app's sign-in step, when a test needs one.
 * @returns The children inside the env.
 *
 * @example
 * render(<ListingFormTestEnv dictionary={en}><Step3Media … /></ListingFormTestEnv>);
 */
export function ListingFormTestEnv({
  children,
  dictionary = az,
  locale = 'az',
  http = testHttp,
  auth,
  renderSignIn,
}: {
  children: ReactNode;
  dictionary?: TranslationDictionary;
  locale?: Locale;
  http?: ListingFormHttp;
  auth?: Partial<ListingFormAuth>;
  renderSignIn?: ListingFormEnv['renderSignIn'];
}) {
  // memoised like the site's I18nProvider memoises `t`, so effects that depend on it stay quiet
  const t = useMemo(() => createT(dictionary, locale), [dictionary, locale]);
  const env: ListingFormEnv = {
    http,
    t,
    locale,
    auth: { ...GUEST, ...auth },
    Link: ({ href, children: linkChildren, ...rest }) => <a href={href} {...rest}>{linkChildren}</a>,
    renderSignIn,
  };
  return <ListingFormEnvProvider env={env}>{children}</ListingFormEnvProvider>;
}
