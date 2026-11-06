import type { Car, DealerPublic } from '@cars/types';
import type { FaqPageContent } from '../info/types';
import { fuelTypeKey, transmissionTypeKey } from '../index';
import { getT } from '../i18n';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '../product/flags';
import { withLocale } from './localeUrl';
import { carListingSlug } from './listingSlug';
import { listingPath, PATH_CATALOG, PATH_SHOWROOMS } from './paths';
import { absoluteUrl, getSiteUrl, SITE_NAME, SITE_SUPPORT_EMAIL } from './site';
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
export function organizationSchema() {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: getSiteUrl(),
    logo: absoluteUrl('/og-default.jpg'),
    email: SITE_SUPPORT_EMAIL,
  });
}

/**
 * WebSite schema. SearchAction points at the cars catalog (make filter),
 * which matches how discovery works on Avtoline today.
 */
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getSiteUrl(),
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: getSiteUrl(),
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${getSiteUrl()}${withLocale(DEFAULT_LOCALE, PATH_CATALOG)}?make={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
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
      logo: { '@type': 'ImageObject', url: absoluteUrl('/og-default.jpg') },
    },
  });
}
