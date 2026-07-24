import type { Car, DealerPublic } from '@cars/types';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '../index';
import { absoluteUrl, getSiteUrl, SITE_NAME } from './site';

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

export function carListingSchema(car: Car) {
  const name = `${car.year} ${car.make} ${car.model}`;
  const images = car.media
    .filter((m) => m.mediaType === 'IMAGE')
    .map((m) => m.url);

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
    fuelType: FUEL_TYPE_LABELS[car.fuelType] ?? car.fuelType,
    vehicleTransmission: TRANSMISSION_LABELS[car.transmission] ?? car.transmission,
    color: car.color,
    numberOfDoors: car.doors ?? undefined,
    bodyType: car.bodyType ?? undefined,
    itemCondition:
      car.condition === 'NEW'
        ? 'https://schema.org/NewCondition'
        : 'https://schema.org/UsedCondition',
    image: images.length > 0 ? images : car.primaryImageUrl ?? undefined,
    offers: {
      '@type': 'Offer',
      price: car.price,
      priceCurrency: car.priceCurrency ?? 'AZN',
      availability:
        car.status === 'ACTIVE'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url: absoluteUrl(`/cars/${car.slug}`),
      seller: compact({
        '@type': 'AutoDealer',
        name: car.dealerName,
        url: car.dealerSlug ? absoluteUrl(`/dealers/${car.dealerSlug}`) : undefined,
      }),
    },
  });
}

export function dealerSchema(dealer: DealerPublic) {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: dealer.companyName,
    description: dealer.description ?? undefined,
    image: dealer.logoUrl ?? undefined,
    telephone: dealer.phone ?? undefined,
    email: dealer.contactEmail ?? undefined,
    url: dealer.slug ? absoluteUrl(`/dealers/${dealer.slug}`) : absoluteUrl(`/dealers/${dealer.id}`),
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

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: getSiteUrl(),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${getSiteUrl()}/cars?make={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
