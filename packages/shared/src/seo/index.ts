export {
  getSiteUrl,
  SITE_NAME,
  SITE_LOCALE,
  SITE_LANGUAGE,
  SITE_SUPPORT_EMAIL,
  absoluteUrl,
  DEFAULT_OG_IMAGE_PATH,
  defaultOgImage,
} from './site';

export {
  toSeoSlug,
  makeHubPath,
  modelHubPath,
  cityHubPath,
} from './slug';

export {
  carListingSchema,
  dealerSchema,
  breadcrumbSchema,
  websiteSchema,
  organizationSchema,
  faqPageSchema,
  carItemListSchema,
  collectionPageSchema,
  type BreadcrumbItem,
} from './structured-data';

export {
  buildCarPageMeta,
  buildDealerPageMeta,
  buildHubPageMeta,
  toNextMetadata,
  type PageMeta,
} from './metadata';
