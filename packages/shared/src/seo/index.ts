export {
  getSiteUrl,
  SITE_NAME,
  SITE_ALTERNATE_NAME,
  SITE_THEME_COLOR,
  SITE_LOCALE,
  SITE_LANGUAGE,
  SITE_SUPPORT_EMAIL,
  SITE_COMPLAINTS_EMAIL,
  SITE_BUSINESS_EMAIL,
  absoluteUrl,
  DEFAULT_OG_IMAGE_PATH,
  defaultOgImage,
} from './site';

export {
  PATH_CATALOG,
  PATH_LISTING_CREATE,
  PATH_HUB_MAKE,
  PATH_HUB_CITY,
  PATH_ABOUT,
  PATH_CONTACT,
  PATH_FAQ,
  PATH_SAFETY,
  PATH_DEALERS_HELP,
  PATH_TERMS,
  PATH_PRIVACY,
  PATH_RULES,
  PATH_LAW,
  PATH_ORDER_TIPS,
  PATH_COOKIES,
  PATH_RESOURCES,
  PATH_CUSTOMS_CALCULATOR,
  PATH_BLOG,
  PATH_SEARCH,
  blogPostPath,
  PATH_SHOWROOMS,
  listingPath,
  catalogPath,
} from './paths';

export {
  LOCALE_HEADER,
  isLocalePrefix,
  isPublicLocalePath,
  stripLocalePrefix,
  withLocale,
  replaceLocaleInPath,
  hreflangLanguages,
  resolveLocale,
} from './localeUrl';

export {
  toSeoSlug,
  makeHubPath,
  modelHubPath,
  yearHubPath,
  cityHubPath,
} from './slug';

export { carListingSlug } from './listingSlug';

export {
  carListingSchema,
  dealerSchema,
  breadcrumbSchema,
  websiteSchema,
  organizationSchema,
  faqPageSchema,
  carItemListSchema,
  collectionPageSchema,
  articleSchema,
  webPageSchema,
  organizationId,
  websiteId,
  blogSchema,
  type BreadcrumbItem,
} from './structured-data';

export {
  buildCarPageMeta,
  buildDealerPageMeta,
  buildDealerMakePageMeta,
  buildHubPageMeta,
  toNextMetadata,
  type PageMeta,
} from './metadata';
