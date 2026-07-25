import type { Car, DealerPublic } from '@cars/types';
import { formatMileage, formatPrice, fuelTypeKey } from '../index';
import { getT } from '../i18n';
import { absoluteUrl, defaultOgImage, SITE_NAME } from './site';

const tAz = getT('az');

/** Framework-agnostic metadata shape — mapped to Next.js Metadata in pages */
export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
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

export function buildCarPageMeta(car: Car): PageMeta {
  const title = `${car.year} ${car.make} ${car.model} — ${formatPrice(car.price, car.priceCurrency ?? 'AZN')}`;
  const description =
    car.description?.slice(0, 155) ??
    `${car.year} ${car.make} ${car.model} satılır. ${formatMileage(car.mileage)} · ${tAz(fuelTypeKey(car.fuelType))} · ${car.location ?? 'Azərbaycan'}. ${car.dealerName}.`;

  const canonical = absoluteUrl(`/cars/${car.slug}`);
  const ogImage = car.primaryImageUrl
    ? [{ url: car.primaryImageUrl, width: 1200, height: 630, alt: title }]
    : [defaultOgImage(title)];

  return {
    title,
    description,
    canonical,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: 'az_AZ',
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

export function buildDealerPageMeta(dealer: DealerPublic): PageMeta {
  const city = dealer.city ?? 'Azərbaycan';
  const title = `${dealer.companyName} — ${city} avtosalonu`;
  const description =
    dealer.description?.slice(0, 155) ??
    `${dealer.companyName} salonundan ${dealer.activeListingCount} aktiv avtomobil elanı. ${city}, Azərbaycan.`;

  const path = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;
  const canonical = absoluteUrl(path);
  const ogImage = dealer.logoUrl
    ? [{ url: dealer.logoUrl, width: 400, height: 400, alt: dealer.companyName }]
    : undefined;

  return {
    title,
    description,
    canonical,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: 'az_AZ',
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

/** Convert PageMeta → Next.js Metadata object */
export function toNextMetadata(
  meta: PageMeta,
  options?: { index?: boolean; follow?: boolean },
) {
  const index = options?.index ?? true;
  const follow = options?.follow ?? true;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: meta.canonical },
    openGraph: meta.openGraph,
    twitter: meta.twitter,
    ...(index && follow
      ? {}
      : { robots: { index, follow } }),
  };
}

/** Hub / catalog page meta from already-localized title & description. */
export function buildHubPageMeta(title: string, description: string, path: string): PageMeta {
  const canonical = absoluteUrl(path);
  const og = defaultOgImage(title);
  return {
    title,
    description,
    canonical,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: SITE_NAME,
      locale: 'az_AZ',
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
