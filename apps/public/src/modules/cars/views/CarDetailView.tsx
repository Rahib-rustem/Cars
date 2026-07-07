import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Car } from '@cars/types';
import { formatPrice, formatMileage, FUEL_TYPE_LABELS, TRANSMISSION_LABELS, CONDITION_LABELS } from '@cars/shared';
import { carListingSchema, breadcrumbSchema } from '@cars/shared/seo';
import { getT } from '@cars/shared/i18n';
import { CarIcon } from '@cars/ui/icons';
import { ListingDetailBadges, PriceBadge } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { InquiryForm } from '../components/InquiryForm';
import { carsApi } from '../services/carsApi';

const t = getT('az');

export async function getCar(slug: string): Promise<Car | null> {
  return carsApi.getBySlug(slug);
}

interface CarDetailViewProps {
  slug: string;
}

export async function CarDetailView({ slug }: CarDetailViewProps) {
  const car = await getCar(slug);
  if (!car) notFound();

  const specs = [
    { label: t('car.year'),         value: car.year },
    { label: t('car.mileage'),      value: formatMileage(car.mileage) },
    { label: t('car.fuel'),         value: FUEL_TYPE_LABELS[car.fuelType] },
    { label: t('car.transmission'), value: TRANSMISSION_LABELS[car.transmission] },
    { label: t('car.condition'),    value: CONDITION_LABELS[car.condition] },
    car.engineSize  ? { label: t('car.engine'), value: `${car.engineSize / 1000}L` } : null,
    car.horsepower  ? { label: t('car.hp'),     value: `${car.horsepower} hp` }      : null,
    car.color       ? { label: t('car.color'),  value: car.color }                   : null,
    car.doors       ? { label: t('car.doors'),  value: car.doors }                   : null,
    car.vin         ? { label: t('car.vin'),    value: car.vin }                     : null,
  ].filter(Boolean) as { label: string; value: string | number }[];

  const breadcrumbs = breadcrumbSchema([
    { name: t('nav.home'),  path: '/' },
    { name: t('nav.cars'),  path: '/cars' },
    { name: `${car.make} ${car.model}`, path: `/cars/${car.slug}` },
  ]);

  return (
    <>
      <JsonLd data={[carListingSchema(car), breadcrumbs]} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Breadcrumb nav */}
        <nav className="mb-6 text-sm text-gray-500" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-gray-700">{t('nav.home')}</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/cars" className="hover:text-gray-700">{t('nav.cars')}</Link></li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-gray-900">{car.make} {car.model}</li>
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-100">
              {car.primaryImageUrl ? (
                <ListingImage
                  src={car.primaryImageUrl}
                  alt={`${car.year} ${car.make} ${car.model}`}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-gray-300">
                  <CarIcon size={96} strokeWidth={0.75} />
                </div>
              )}
            </div>

            {car.media.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {car.media.slice(0, 5).map((m) => (
                  <div key={m.id} className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
                    <ListingImage
                      src={m.url}
                      alt={`${car.make} ${car.model} — ${m.displayOrder + 1}`}
                      fill
                      className="object-cover"
                      sizes="120px"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
              <h2 className="mb-4 font-semibold text-gray-900">{t('car.specs')}</h2>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {specs.map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-gray-500">{s.label}</dt>
                    <dd className="mt-0.5 font-medium text-gray-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {car.description && (
              <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
                <h2 className="mb-3 font-semibold text-gray-900">{t('car.description')}</h2>
                <p className="whitespace-pre-wrap text-sm text-gray-700">{car.description}</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
              <ListingDetailBadges car={car} />

              <h1 className="mt-3 text-2xl font-bold text-gray-900">
                {car.make} {car.model}
              </h1>
              <p className="text-gray-500">{car.year} · {car.location ?? ''}</p>

              <div className="mt-4">
                <p className="text-3xl font-bold text-primary-600">{formatPrice(car.price)}</p>
                <PriceBadge
                  badge={car.priceBadge}
                  estimatedFairPrice={car.estimatedFairPrice}
                  showPrice
                />
              </div>

              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="text-xs text-gray-500">{t('car.seller')}</p>
                {car.dealerSlug && car.dealerName ? (
                  <Link
                    href={`/dealers/${car.dealerSlug}`}
                    className="font-medium text-primary-600 hover:underline"
                  >
                    {car.dealerName}
                  </Link>
                ) : car.dealerName ? (
                  <p className="font-medium text-gray-900">{car.dealerName}</p>
                ) : car.ownerName ? (
                  <p className="font-medium text-gray-900">{car.ownerName}</p>
                ) : (
                  <p className="font-medium text-gray-900">{t('car.seller.private')}</p>
                )}
                {car.dealerVerified && (
                  <p className="text-xs text-green-600">{t('common.verified.dealer')}</p>
                )}
              </div>

              <p className="mt-3 text-xs text-gray-400">
                {t('car.views.count', { count: String(car.viewCount) })}
              </p>
            </div>

            <InquiryForm listingId={car.id} />
          </div>
        </div>
      </div>
    </>
  );
}
