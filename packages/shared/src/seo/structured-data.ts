import type { Car, DealerPublic } from '@cars/types';
import type { FaqPageContent } from '../info/types';
import { fuelTypeKey, transmissionTypeKey } from '../index';
import { getT } from '../i18n';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '../product/flags';
import { withLocale } from './localeUrl';
import { carListingSlug } from './listingSlug';
import { listingPath, PATH_CATALOG, PATH_SHOWROOMS } from './paths';
import { absoluteUrl, getSiteUrl, SITE_ALTERNATE_NAME, SITE_NAME, SITE_SUPPORT_EMAIL } from './site';
import { DEFAULT_LOCALE } from '../i18n/runtime';

const tAz = getT('az');

/** Strip undefined/null keys — keeps JSON-LD clean for crawlers */
function compact<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as T;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** Rolling window, recomputed on every render — listings have no explicit expiry, so this
 * just keeps `priceValidUntil` always in the future rather than claiming a fixed date. Google's
 * product-snippet guidance recommends it; a stale past date can void snippet eligibility. */
function priceValidUntil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().slice(0, 10);
}

export function carListingSchema(car: Car) {
  const name = `${car.year} ${car.make} ${car.model}`;
  const images = car.media
    .filter((m) => m.mediaType === 'IMAGE')
    .map((m) => m.url);
  const itemCondition =
    car.condition === 'NEW'
      ? 'https://schema.org/NewCondition'
      : 'https://schema.org/UsedCondition';

  return compact({
    '@context': 'https://schema.org',
    '@type': 'Car',
    name,
    brand: { '@type': 'Brand', name: car.make },
    model: car.model,
    modelDate: String(car.year),
    vehicleIdentificationNumber: car.vin ?? undefined,
    mileageFromOdometer: {
      '@type': 'QuantitativeValue',
      value: car.mileage,
      unitCode: 'KMT',
    },
    fuelType: tAz(fuelTypeKey(car.fuelType)),
    vehicleTransmission: tAz(transmissionTypeKey(car.transmission)),
    color: car.color,
    numberOfDoors: car.doors ?? undefined,
    bodyType: car.bodyType ?? undefined,
    // schema.org allows itemCondition on Product too, but Google's Product-snippet guidance
    // lists it as an Offer property — keeping it on both is the safest bet for eligibility.
    itemCondition,
    image: images.length > 0 ? images : car.primaryImageUrl ?? undefined,
    offers: {
      '@type': 'Offer',
      price: car.price,
      priceCurrency: car.priceCurrency ?? 'AZN',
      priceValidUntil: priceValidUntil(),
      itemCondition,
      availability:
        car.status === 'ACTIVE'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url: absoluteUrl(listingPath(carListingSlug(car))),
      seller: compact({
        '@type':
          PUBLIC_SHOWROOM_PROGRAM_ENABLED && car.dealerId != null ? 'AutoDealer' : 'Person',
        name: car.dealerName || car.ownerName || car.contactName || undefined,
      }),
    },
  });
}

/**
 * AutoDealer for a salon page. {@code makes} (the salon's live stock by brand) becomes `brand`.
 * Working hours are free text in the profile, not schema.org's "Mo-Fr 09:00-18:00" format, so
 * they are left out rather than emitted invalid.
 */
export function dealerSchema(dealer: DealerPublic, makes: string[] = []) {
  const covers = (dealer.coverPhotoUrls ?? []).filter((u): u is string => Boolean(u?.trim()));
  const images = [...new Set([dealer.logoUrl, ...covers, dealer.coverPhotoUrl].filter((u): u is string => Boolean(u)))];
  const amenities = [
    dealer.offersFinancing && 'Financing',
    dealer.offersTradeIn && 'Trade-in',
    dealer.offersWarranty && 'Warranty',
    dealer.offersTestDrive && 'Test drive',
  ].filter((name): name is string => Boolean(name));
  return compact({
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: dealer.companyName,
    description: dealer.description ?? undefined,
    image: images.length > 1 ? images : images[0],
    sameAs: dealer.website || undefined,
    brand: makes.length ? makes.map((name) => ({ '@type': 'Brand', name })) : undefined,
    amenityFeature: amenities.length
      ? amenities.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true }))
      : undefined,
    telephone: dealer.phone ?? undefined,
    email: dealer.contactEmail ?? undefined,
    url: dealer.slug
      ? absoluteUrl(`${PATH_SHOWROOMS}/${dealer.slug}`)
      : absoluteUrl(`${PATH_SHOWROOMS}/${dealer.id}`),
    address: dealer.address || dealer.city
      ? compact({
          '@type': 'PostalAddress',
          streetAddress: dealer.address ?? undefined,
          addressLocality: dealer.city ?? undefined,
          addressCountry: dealer.country ?? 'AZ',
        })
      : undefined,
  });
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Sitewide Organization — use on homepage (with WebSite). */
/** One id per site-wide entity, so every schema can point at the same Organization / WebSite. */
export const organizationId = () => `${getSiteUrl()}/#organization`;
export const websiteId = () => `${getSiteUrl()}/#website`;

export function organizationSchema() {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': organizationId(),
    name: SITE_NAME,
    url: getSiteUrl(),
    // the header wordmark on a white square — the 1200×630 share image was given before 2026-11-17
    logo: absoluteUrl('/logo-512x512.png'),
    email: SITE_SUPPORT_EMAIL,
  });
}

/**
 * WebSite schema — the site name Google shows above a result. Before 2026-11-17 it repeated the
 * Organization inline (now an `@id` reference) and carried a SearchAction for the sitelinks search
 * box, which Google retired in November 2024 (it did nothing).
 */
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': websiteId(),
    // Google picks the site name shown above a result from here (with og:site_name and the
    // home title) — the domain is shown while they disagree or this is missing.
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAME,
    url: getSiteUrl(),
    publisher: { '@id': organizationId() },
  };
}

export function faqPageSchema(content: FaqPageContent) {
  const entities = content.categories.flatMap((category) =>
    category.items.map((item) => ({
      '@type': 'Question' as const,
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer' as const,
        text: item.answer,
      },
    })),
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entities,
  };
}

/** ItemList for the first page of listing results (home / elanlar). */
export function carItemListSchema(
  cars: Car[],
  listPath: string = withLocale(DEFAULT_LOCALE, PATH_CATALOG),
  locale: typeof DEFAULT_LOCALE = DEFAULT_LOCALE,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: cars.map((car, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(withLocale(locale, listingPath(carListingSlug(car)))),
      name: `${car.year} ${car.make} ${car.model}`,
    })),
    url: absoluteUrl(withLocale(locale, listPath)),
  };
}

export function collectionPageSchema(name: string, path: string, description?: string) {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description: description ?? undefined,
    url: absoluteUrl(path),
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: getSiteUrl(),
    },
  });
}

/**
 * A plain content page (help, legal, about, contact, calculator) — before 2026-11-17 these carried
 * no structured data at all (only the FAQ page had FAQPage).
 */
export function webPageSchema(params: {
  name: string;
  description?: string;
  path: string;
  locale: string;
  type?: 'WebPage' | 'AboutPage' | 'ContactPage';
}) {
  return compact({
    '@context': 'https://schema.org',
    '@type': params.type ?? 'WebPage',
    name: params.name,
    description: params.description ?? undefined,
    url: absoluteUrl(params.path),
    inLanguage: params.locale,
    isPartOf: { '@id': websiteId() },
  });
}

/** The /bloq list — a Blog with its posts (before 2026-11-17 the page carried no structured data). */
export function blogSchema(params: {
  name: string;
  description?: string;
  path: string;
  locale: string;
  posts: { title: string; description: string; path: string; publishedAt: string }[];
}) {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: params.name,
    description: params.description ?? undefined,
    url: absoluteUrl(params.path),
    inLanguage: params.locale,
    publisher: { '@type': 'Organization', name: SITE_NAME, url: getSiteUrl() },
    blogPost: params.posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      url: absoluteUrl(post.path),
      datePublished: post.publishedAt,
    })),
  });
}

export function articleSchema(params: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
}) {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.title,
    description: params.description,
    datePublished: params.publishedAt,
    url: absoluteUrl(params.path),
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: absoluteUrl('/logo-512x512.png') },
    },
  });
}
