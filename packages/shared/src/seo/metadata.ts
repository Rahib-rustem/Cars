import type { Car, DealerPublic } from '@cars/types';
import { formatMileage, formatPrice, fuelTypeKey } from '../index';
import { getT, type Locale } from '../i18n';
import { DEFAULT_LOCALE } from '../i18n/runtime';
import { hreflangLanguages, withLocale } from './localeUrl';
import { carListingSlug } from './listingSlug';
import { toSeoSlug } from './slug';
import { listingPath, PATH_SHOWROOMS } from './paths';
import { absoluteUrl, defaultOgImage, SITE_NAME } from './site';

const OG_LOCALE: Record<Locale, string> = {
  az: 'az_AZ',
  en: 'en_US',
  ru: 'ru_RU',
};

/** Framework-agnostic metadata shape — mapped to Next.js Metadata in pages */
export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  /** Locale-less path used to build hreflang alternates */
  pathWithoutLocale: string;
  openGraph: {
    title: string;
    description: string;
    type: 'website' | 'article';
    siteName: string;
    locale: string;
    url: string;
    images?: { url: string; width: number; height: number; alt: string }[];
  };
  twitter: {
    card: 'summary_large_image';
    title: string;
    description: string;
    images?: string[];
  };
}

export function buildCarPageMeta(car: Car, locale: Locale = DEFAULT_LOCALE): PageMeta {
  const t = getT(locale);
  const path = listingPath(carListingSlug(car));
  const title = `${car.year} ${car.make} ${car.model} — ${formatPrice(car.price, car.priceCurrency ?? 'AZN')}`;
  const description =
    car.description?.slice(0, 155) ??
    `${car.year} ${car.make} ${car.model} · ${formatMileage(car.mileage, locale, car.mileageUnit ?? 'km')} · ${t(fuelTypeKey(car.fuelType))} · ${car.location ?? 'Azərbaycan'}.`;

  const canonical = absoluteUrl(withLocale(locale, path));
  const ogImage = car.primaryImageUrl
    ? [{ url: car.primaryImageUrl, width: 1200, height: 630, alt: title }]
    : [defaultOgImage(title)];

  return {
    title,
    description,
    canonical,
    pathWithoutLocale: path,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      url: canonical,
      images: ogImage,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: car.primaryImageUrl ? [car.primaryImageUrl] : [defaultOgImage(title).url],
    },
  };
}

export function buildDealerPageMeta(dealer: DealerPublic, locale: Locale = DEFAULT_LOCALE): PageMeta {
  const city = dealer.city ?? 'Azərbaycan';
  const title = `${dealer.companyName} — ${city}`;
  const description =
    dealer.description?.slice(0, 155) ??
    `${dealer.companyName} · ${dealer.activeListingCount} · ${city}`;

  const path = dealer.slug
    ? `${PATH_SHOWROOMS}/${dealer.slug}`
    : `${PATH_SHOWROOMS}/${dealer.id}`;
  const canonical = absoluteUrl(withLocale(locale, path));
  const ogImage = dealer.logoUrl
    ? [{ url: dealer.logoUrl, width: 400, height: 400, alt: dealer.companyName }]
    : undefined;

  return {
    title,
    description,
    canonical,
    pathWithoutLocale: path,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      url: canonical,
      images: ogImage,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: dealer.logoUrl ? [dealer.logoUrl] : undefined,
    },
  };
}

/** Salon × make page (`/avtosalonlar/{slug}/{makeSlug}`) — e.g. "Toyota — Baku Motors". */
export function buildDealerMakePageMeta(
  dealer: DealerPublic,
  make: string,
  count: number,
  locale: Locale = DEFAULT_LOCALE,
): PageMeta {
  const base = buildDealerPageMeta(dealer, locale);
  const city = dealer.city ?? 'Azərbaycan';
  const path = `${base.pathWithoutLocale}/${toSeoSlug(make)}`;
  const canonical = absoluteUrl(withLocale(locale, path));
  const title = `${make} — ${dealer.companyName}`;
  const description = `${dealer.companyName} · ${make} · ${count} · ${city}`;
  return {
    ...base,
    title,
    description,
    canonical,
    pathWithoutLocale: path,
    openGraph: { ...base.openGraph, title, description, url: canonical },
    twitter: { ...base.twitter, title, description },
  };
}

/** Convert PageMeta → Next.js Metadata object (includes hreflang). */
export function toNextMetadata(
  meta: PageMeta,
  options?: { index?: boolean; follow?: boolean },
) {
  const index = options?.index ?? true;
  const follow = options?.follow ?? true;
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: meta.canonical,
      languages: hreflangLanguages(meta.pathWithoutLocale),
    },
    openGraph: meta.openGraph,
    twitter: meta.twitter,
    ...(index && follow ? {} : { robots: { index, follow } }),
  };
}

/** Hub / catalog page meta from already-localized title & description. */
export function buildHubPageMeta(
  title: string,
  description: string,
  pathWithoutLocale: string,
  locale: Locale = DEFAULT_LOCALE,
): PageMeta {
  const canonical = absoluteUrl(withLocale(locale, pathWithoutLocale));
  const og = defaultOgImage(title);
  return {
    title,
    description,
    canonical,
    pathWithoutLocale,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      url: canonical,
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [og.url],
    },
  };
}
