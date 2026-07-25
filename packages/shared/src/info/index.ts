import type { Locale } from '../i18n';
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
} from './sanitizePublicContent';

const byLocale = { az, en, ru } as const;

export function getInfoPageContent(locale: Locale, pageId: InfoPageId): InfoPageContent {
  const map = byLocale[locale] ?? byLocale.az;
  return map[pageId];
}

/** Əsas marşrutlar — elan portalı praktikasına uyğun URL strukturu */
export const INFO_PAGE_PATHS: Record<InfoPageId, string> = {
  about: '/about',
  contact: '/contact',
  faq: '/help/popular_questions',
  terms: '/pages/terms-and-conditions',
  privacy: '/pages/privacy',
  cookies: '/legal/cookies',
  safety: '/help/safety',
  'posting-rules': '/pages/rules',
  'dealers-help': '/help/dealers',
  law: '/pages/law',
  'order-recommendations': '/pages/order-recommendations',
};

/** Köhnə URL-lərdən yönləndirmə */
export const INFO_ROUTE_ALIASES: Record<string, InfoPageId> = {
  '/faq': 'faq',
  '/legal/terms': 'terms',
  '/terms': 'terms',
  '/help/posting-rules': 'posting-rules',
};

/** Public sitemap — excludes paused showroom program pages. */
export const SITEMAP_INFO_ROUTES = Object.entries(INFO_PAGE_PATHS)
  .filter(([pageId]) => isPublicInfoPageId(pageId as InfoPageId))
  .map(([, path]) => path);
