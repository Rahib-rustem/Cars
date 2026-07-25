import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Car } from '@cars/types';
import { formatPrice, formatMileage, formatShortDate, fuelTypeKey, transmissionTypeKey, conditionTypeKey } from '@cars/shared';
import { carListingSchema, breadcrumbSchema, makeHubPath, modelHubPath, cityHubPath } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { getLocale } from '@/shared/i18n/getLocale';
import { CarIcon } from '@cars/ui/icons';
import { Badge, ListingDetailBadges, cn } from '@/design-system';
import { RichTextViewer, isEmptyHtml } from '@cars/ui/rich-text-editor';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { ContactSellerSection } from '../components/ContactSellerSection';
import { SimilarListings } from '../components/SimilarListings';
import { CarPhotoGallery, type CarPhotoGalleryItem } from '../components/CarPhotoGallery';
import { ListingDetailActions } from '../components/ListingDetailActions';
import { SoldListingBanner, SoldListingStamp } from '../components/SoldListingNotice';
import { carsApi } from '../services/carsApi';


export async function getCar(slug: string): Promise<Car | null> {
  return carsApi.getBySlug(slug);
}

function resolveSellerPhone(car: Car): string | null {
  return car.contactPhone ?? car.dealerPhone ?? car.ownerPhone ?? null;
}

function resolveSellerName(car: Car, fallback: string): string {
  return car.contactName?.trim() || car.dealerName || car.ownerName || fallback;
}

interface CarDetailViewProps {
  slug: string;
}

export async function CarDetailView({ slug }: CarDetailViewProps) {
  const t = await getServerT();
  const locale = await getLocale();
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';

  const car = await getCar(slug);
  if (!car) notFound();

  const isSold = car.status === 'SOLD';
  const sellerName = resolveSellerName(car, t('car.seller.private'));
  const sellerPhone = resolveSellerPhone(car);
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const listingTitle = `${car.make} ${car.model}`;

  const galleryItems: CarPhotoGalleryItem[] = (() => {
    const images: CarPhotoGalleryItem[] = car.media
      .filter((m) => m.mediaType === 'IMAGE')
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((m) => ({ id: m.id, url: m.url, kind: 'image' as const }));

    if (images.length === 0 && car.primaryImageUrl) {
      images.push({ id: 0, url: car.primaryImageUrl, kind: 'image' });
    }

    const video = car.media.find((m) => m.mediaType === 'VIDEO');
    if (!video) return images;

    const posterUrl = images[0]?.url ?? car.primaryImageUrl ?? undefined;
    const insertAt = (car.id * 7) % (images.length + 1);
    const items = [...images];
    items.splice(insertAt, 0, {
      id: video.id,
      url: video.url,
      kind: 'video',
      posterUrl,
    });
    return items;
  })();

  const specs = [
    { label: t('car.year'),         value: car.year },
    { label: t('car.mileage'),      value: formatMileage(car.mileage) },
    { label: t('car.fuel'),         value: t(fuelTypeKey(car.fuelType)) },
    { label: t('car.transmission'), value: t(transmissionTypeKey(car.transmission)) },
    { label: t('car.condition'),    value: t(conditionTypeKey(car.condition)) },
    car.hasHit      ? { label: t('car.condition.hasHit'), value: t('common.yes') } : null,
    car.painted     ? { label: t('car.condition.painted'), value: t('common.yes') } : null,
    car.forParts    ? { label: t('car.condition.forParts'), value: t('common.yes') } : null,
    car.engineSize  ? { label: t('car.engine'), value: `${car.engineSize / 1000}L` } : null,
    car.horsepower  ? { label: t('car.hp'),     value: `${car.horsepower} hp` }      : null,
    car.color       ? { label: t('car.color'),  value: car.color }                   : null,
    car.doors       ? { label: t('car.doors'),  value: car.doors }                   : null,
    car.vin         ? { label: t('car.vin'),    value: car.vin }                     : null,
  ].filter(Boolean) as { label: string; value: string | number }[];

  const makePath = makeHubPath(car.make);
  const modelPath = modelHubPath(car.make, car.model);
  const cityPath = car.location ? cityHubPath(car.location) : null;

  const crumbItems = [
    { name: t('nav.home'), path: '/' },
    { name: t('nav.cars'), path: '/cars' },
    { name: car.make, path: makePath },
    { name: car.model, path: modelPath },
    { name: listingTitle, path: `/cars/${car.slug}` },
  ];
  const breadcrumbs = breadcrumbSchema(crumbItems);

  return (
    <>
      <JsonLd data={[carListingSchema(car), breadcrumbs]} />

      <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <nav className="mb-6 text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbItems.map((crumb, i) => {
              const isCurrent = i === crumbItems.length - 1;
              return (
                <li key={`${crumb.path}-${i}`} className="flex items-center gap-1.5">
                  {i > 0 ? <span aria-hidden="true">/</span> : null}
                  {isCurrent ? (
                    <span className="font-medium text-gray-900" aria-current="page">
                      {crumb.name}
                    </span>
                  ) : (
                    <Link href={crumb.path} className="hover:text-gray-700">
                      {crumb.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {isSold && (
          <SoldListingBanner
            title={t('car.sold.banner')}
            hint={t('car.sold.hint')}
            className="mb-6"
          />
        )}

        <header className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            {isSold && (
              <Badge variant="gray" className="border-slate-300 bg-slate-900 text-white">
                {t('status.sold')}
              </Badge>
            )}
            <ListingDetailBadges car={car} />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">
            {listingTitle}
          </h1>
          <p className="mt-1 text-gray-500">
            {car.year}
            {cityPath ? (
              <>
                {' · '}
                <Link href={cityPath} className="hover:text-primary-600 hover:underline">
                  {car.location}
                </Link>
              </>
            ) : null}
          </p>
          {car.createdAt ? (
            <p className="mt-1 text-xs text-gray-400">
              <time dateTime={car.createdAt}>{formatShortDate(car.createdAt, localeTag)}</time>
            </p>
          ) : null}
        </header>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {galleryItems.length > 0 ? (
              <div className={cn('relative', isSold && '[&_img]:grayscale [&_video]:grayscale')}>
                <CarPhotoGallery
                  items={galleryItems}
                  alt={`${car.year} ${car.make} ${car.model}`}
                />
                {isSold && (
                  <SoldListingStamp
                    stamp={t('car.sold.stamp')}
                    className="inset-x-0 bottom-auto top-0 aspect-[16/10] h-auto"
                  />
                )}
              </div>
            ) : (
              <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-2xl bg-gray-100 text-gray-300">
                <CarIcon size={96} strokeWidth={0.75} />
                {isSold && <SoldListingStamp stamp={t('car.sold.stamp')} />}
              </div>
            )}

            <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card" aria-labelledby="car-specs-heading">
              <h2 id="car-specs-heading" className="mb-4 font-semibold text-gray-900">{t('car.specs')}</h2>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {specs.map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-gray-500">{s.label}</dt>
                    <dd className="mt-0.5 font-medium text-gray-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {!isEmptyHtml(car.description ?? '') && (
              <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card" aria-labelledby="car-description-heading">
                <h2 id="car-description-heading" className="mb-3 font-semibold text-gray-900">{t('car.description')}</h2>
                <RichTextViewer html={car.description!} />
              </section>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
              <ListingDetailActions
                carId={car.id}
                slug={car.slug ?? String(car.id)}
                title={`${car.year} ${car.make} ${car.model}`}
              />

              <div className="mt-4">
                <p
                  className={cn(
                    'text-3xl font-bold',
                    isSold ? 'text-gray-400 line-through decoration-slate-400' : 'text-primary-600',
                  )}
                >
                  {formatPrice(car.price, priceCurrency)}
                </p>
                {isSold ? (
                  <p className="mt-1 text-sm font-semibold text-slate-700">{t('car.sold.banner')}</p>
                ) : null}
              </div>

              <p className="mt-3 text-xs text-gray-400">
                {t('car.views.count', { count: String(car.viewCount) })}
              </p>
            </div>

            {isSold ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                <p className="font-semibold text-slate-900">{t('status.sold')}</p>
                <p className="mt-1">{t('car.sold.hint')}</p>
              </div>
            ) : (
              <ContactSellerSection
                listingId={car.id}
                sellerName={sellerName}
                sellerPhone={sellerPhone}
                dealerSlug={car.dealerSlug}
                dealerVerified={car.dealerVerified}
                dealerId={car.dealerId}
                ownerId={car.ownerId}
              />
            )}
          </aside>
        </div>

        <SimilarListings car={car} />
      </article>
    </>
  );
}
