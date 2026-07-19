import { getT, type Locale } from '@cars/shared/i18n';
import { getLocale } from './getLocale';

/** Cookie-aware `getT` for RSC pages and server views. */
export async function getServerT(locale?: Locale) {
  return getT(locale ?? (await getLocale()));
}
