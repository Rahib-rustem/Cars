import type { Locale } from '../i18n';
import {
  PATH_ABOUT,
  PATH_CONTACT,
  PATH_COOKIES,
  PATH_DEALERS_HELP,
  PATH_IMPORTER_HELP,
  PATH_FAQ,
  PATH_LAW,
  PATH_ORDER_TIPS,
  PATH_PRIVACY,
  PATH_RULES,
  PATH_SAFETY,
  PATH_TERMS,
} from '../seo/paths';
import type { InfoPageContent, InfoPageId } from './types';
import az from './content/az';
import en from './content/en';
import ru from './content/ru';
import { isPublicInfoPageId } from './sanitizePublicContent';

export type {
  InfoPageId,
  InfoPageContent,
  LegalSection,
  FaqCategory,
  FaqItem,
  AboutPageContent,
  ContactPageContent,
  FaqPageContent,
  LegalPageContent,
  LawPageContent,
} from './types';

export {
  HIDDEN_PUBLIC_INFO_PAGE_IDS,
  isPublicInfoPageId,
  rebrandLegacyProductCopy,
  sanitizePublicInfoContent,
  assertNoPausedDealerLexicon,
} from './sanitizePublicContent';

export {
  scrubPausedDealerCopy,
  scrubPausedDealerTree,
  containsPausedDealerLexicon,
} from './scrubPausedDealerCopy';

const byLocale = { az, en, ru } as const;

export function getInfoPageContent(locale: Locale, pageId: InfoPageId): InfoPageContent {
  const map = byLocale[locale] ?? byLocale.az;
  return map[pageId];
}

/** Canonical public paths — Azerbaijani segments (SEO). */
export const INFO_PAGE_PATHS: Record<InfoPageId, string> = {
  about: PATH_ABOUT,
  contact: PATH_CONTACT,
  faq: PATH_FAQ,
  terms: PATH_TERMS,
  privacy: PATH_PRIVACY,
  cookies: PATH_COOKIES,
  safety: PATH_SAFETY,
  'posting-rules': PATH_RULES,
  'dealers-help': PATH_DEALERS_HELP,
  'importer-help': PATH_IMPORTER_HELP,
  law: PATH_LAW,
  'order-recommendations': PATH_ORDER_TIPS,
};

/** Legacy English / short URLs → page id (301 handled in next.config). */
export const INFO_ROUTE_ALIASES: Record<string, InfoPageId> = {
  '/faq': 'faq',
  '/help/popular_questions': 'faq',
  '/legal/terms': 'terms',
  '/terms': 'terms',
  '/pages/terms-and-conditions': 'terms',
  '/help/posting-rules': 'posting-rules',
  '/pages/rules': 'posting-rules',
  '/about': 'about',
  '/contact': 'contact',
  '/help/safety': 'safety',
  '/pages/privacy': 'privacy',
  '/legal/privacy': 'privacy',
  '/legal/cookies': 'cookies',
  '/pages/law': 'law',
  '/pages/order-recommendations': 'order-recommendations',
  '/help/dealers': 'dealers-help',
  '/help/importer': 'importer-help',
};

/** Public sitemap — excludes paused showroom program pages. */
export const SITEMAP_INFO_ROUTES = Object.entries(INFO_PAGE_PATHS)
  .filter(([pageId]) => isPublicInfoPageId(pageId as InfoPageId))
  .map(([, path]) => path);
