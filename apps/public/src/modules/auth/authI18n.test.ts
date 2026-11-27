import { describe, expect, it } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import ru from '@cars/shared/i18n/translations/ru';
import { ERROR_I18N_KEYS } from '@cars/shared/errors';

/**
 * Every auth text exists in az, en and ru, is not empty and not left in Azerbaijani in en/ru
 * (CASES.md AUTH-I18N-*). Every auth ErrorCode the backend emits has a message in all three.
 */
const AUTH_PREFIXES = ['auth.', 'account.security.', 'error.auth.'];

const BACKEND_AUTH_CODES = [
  // ErrorCode.java AUTH_* + the ones auth endpoints answer with (FLOW.md §6)
  'auth.invalid_credentials', 'auth.account_disabled', 'auth.unauthorized', 'auth.forbidden',
  'auth.csrf_invalid',
  'auth.email_in_use', 'auth.reset_token_invalid', 'auth.reset_token_expired',
  'auth.password_login_admin_only', 'auth.otp_invalid', 'auth.otp_expired',
  'auth.otp_limit_exceeded', 'auth.otp_rate_limit', 'auth.login_rate_limit',
  'auth.refresh_invalid', 'auth.refresh_expired', 'auth.refresh_reused',
  'auth.admin_register_forbidden', 'auth.admin_bootstrap_closed',
  'auth.admin_bootstrap_secret_invalid', 'auth.user_not_found',
  'service.sms_unavailable', 'validation.phone', 'validation.required', 'validation.failed',
];

type Dict = Record<string, string>;
const dicts: Record<string, Dict> = { az: az as Dict, en: en as unknown as Dict, ru: ru as unknown as Dict };

function authKeys(d: Dict): string[] {
  return Object.keys(d).filter((k) => AUTH_PREFIXES.some((p) => k.startsWith(p))).sort();
}

function messageKey(code: string): string {
  return (ERROR_I18N_KEYS as Record<string, string>)[code] ?? `error.${code}`;
}

describe('auth texts — az / en / ru', () => {
  it('the same auth keys exist in all three languages', () => {
    expect(authKeys(dicts.en)).toEqual(authKeys(dicts.az));
    expect(authKeys(dicts.ru)).toEqual(authKeys(dicts.az));
  });

  it.each(['az', 'en', 'ru'])('%s: no auth text is blank (except the intentionally empty hint/suffix)', (lang) => {
    const allowedEmpty = new Set(['auth.phone.hint', 'auth.terms.suffix']);
    const blank = authKeys(dicts[lang]).filter((k) => !allowedEmpty.has(k) && !dicts[lang][k]?.trim());
    expect(blank).toEqual([]);
  });

  it.each(['en', 'ru'])('%s: no auth text left identical to Azerbaijani (untranslated)', (lang) => {
    const sameAsAz = authKeys(dicts.az).filter(
      // placeholders (example e-mail, password dots) are language-neutral on purpose
      (k) => !k.startsWith('auth.placeholder.') && dicts.az[k].trim().length > 6
        && dicts[lang][k] === dicts.az[k] && !/\{\{|^\+?\d|^[\d\s]+$/.test(dicts.az[k]),
    );
    expect(sameAsAz).toEqual([]);
  });

  it.each(['az', 'en', 'ru'])('%s: every auth error code the backend can answer has a message', (lang) => {
    const missing = BACKEND_AUTH_CODES.filter((code) => !dicts[lang][messageKey(code)]);
    expect(missing).toEqual([]);
  });
});
