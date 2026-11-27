'use client';

import { createContext, useContext, type ComponentType, type ReactNode } from 'react';
import type { Locale, TranslationKey } from '@cars/shared/i18n';
import type { AuthResponse, Role } from '@cars/types';
import type { ListingFormHttp } from '../api/http';

/** Translates a key with optional `{{name}}` replacements — the same signature in both apps. */
export type ListingFormTranslate = (key: TranslationKey, replacements?: Record<string, string>) => string;

/** Who is filling the form. `null` user = a guest (site only; the admin panel never has one). */
export interface ListingFormAuth {
  user: {
    id: number;
    role: Role;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  } | null;
  isAuthenticated: boolean;
  /** True while the app is still restoring the session — the form waits before prefilling contact. */
  isLoading: boolean;
  /** True once a session can call signed-in endpoints (the price check needs one). */
  isSessionReady: boolean;
  /** Stores a session the guest just created through `renderSignIn`. */
  login?: (response: AuthResponse) => void;
  /** Keeps the app's cached user in step after publishing (the contact name becomes the account name). */
  patchUser?: (patch: { firstName?: string; lastName?: string }) => void;
}

/** A link inside the form (terms, rules) — `next/link` on the site, a plain anchor or router link elsewhere. */
export type ListingFormLink = ComponentType<{
  href: string;
  className?: string;
  target?: string;
  rel?: string;
  children: ReactNode;
}>;

/**
 * Everything the listing form needs from the app it runs in. The form itself — catalog cascade,
 * media upload, validators, publish — lives once in this package; these are the only things
 * that differ between the site and the admin panel (docs/architecture.md §2).
 */
export interface ListingFormEnv {
  http: ListingFormHttp;
  t: ListingFormTranslate;
  locale: Locale;
  auth: ListingFormAuth;
  Link: ListingFormLink;
  /**
   * Renders the sign-in step a guest passes at publish (the site's OTP flow). Absent where
   * everyone is already signed in (the admin panel) — the form then never shows the step.
   */
  renderSignIn?: (props: { onSuccess: (response: AuthResponse) => void | Promise<void>; disabled?: boolean }) => ReactNode;
  /**
   * Makes sure a CSRF cookie exists before a guest's first upload (the guest has never called
   * anything that sets one, and every media call is a CSRF-protected POST). Signed-in users
   * already have it. The site passes its `ensureCsrf`.
   */
  ensureCsrf?: () => Promise<void>;
  /**
   * Overrides who may mark a listing "by order" (Sifarişlə). Unset: a signed-in dealer, as on the
   * site. The admin panel sets it to "a salon is selected" — the server allows by-order only on a
   * salon's listing.
   */
  orderListingEligible?: boolean;
  /**
   * Shows the credit-rate field next to "Kreditlə" (an admin-only listing attribute; the site never
   * offers it). Unset/false: the field is hidden and no rate is sent.
   */
  allowCreditRate?: boolean;
}

const ListingFormEnvContext = createContext<ListingFormEnv | null>(null);

/**
 * Supplies the app-specific pieces to every listing-form component below it.
 *
 * @param props.env - The app's HTTP client, translations, session and link component.
 * @param props.children - The form (or any part of it).
 * @returns The children, with the environment available to `useListingFormEnv`.
 *
 * @example
 * <ListingFormEnvProvider env={{ http: apiClient, t, locale, auth, Link: NextLink, renderSignIn }}>
 *   <CreateListingForm onCreated={(car) => router.push('/account')} />
 * </ListingFormEnvProvider>
 */
export function ListingFormEnvProvider({ env, children }: { env: ListingFormEnv; children: ReactNode }) {
  return <ListingFormEnvContext.Provider value={env}>{children}</ListingFormEnvContext.Provider>;
}

/**
 * Reads the environment the app supplied. Throws when a form component is rendered without
 * `ListingFormEnvProvider` — a wiring mistake that must fail loudly, never silently fall back.
 *
 * @returns The current `ListingFormEnv`.
 * @throws Error when no provider is above the caller.
 *
 * @example
 * const { http, auth } = useListingFormEnv();
 * const isGuest = !auth.isAuthenticated;
 */
export function useListingFormEnv(): ListingFormEnv {
  const env = useContext(ListingFormEnvContext);
  if (!env) {
    throw new Error('Listing form rendered without ListingFormEnvProvider — see packages/listing-form/docs/architecture.md');
  }
  return env;
}

/**
 * The translation half of the environment, shaped like the site's `useI18n()` so moved
 * components keep their `const { t, locale } = …` line unchanged.
 *
 * @returns `t` and the current `locale`.
 *
 * @example
 * const { t } = useListingFormI18n();
 * t('listing.create.publish'); // "Elan yayımla"
 */
export function useListingFormI18n(): { t: ListingFormTranslate; locale: Locale } {
  const { t, locale } = useListingFormEnv();
  return { t, locale };
}
