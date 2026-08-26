import { notFound, redirect } from 'next/navigation';
import type { Car } from '@cars/types';
import { formatPrice, formatMileage, formatDateTime, formatListingTitle, fuelTypeKey, transmissionTypeKey, conditionTypeKey, carListingSlug } from '@cars/shared';
import {
  carListingSchema,
  makeHubPath,
  modelHubPath,
  yearHubPath,
  cityHubPath,
  withLocale,
} from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { getLocale } from '@/shared/i18n/getLocale';
import { AlertIcon, CarIcon, EyeIcon } from '@cars/ui/icons';
import { Badge, ListingDetailBadges, cn } from '@/design-system';
import { isEmptyHtml } from '@cars/ui/rich-text-editor/html-text';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { ContactSellerSection } from '../components/ContactSellerSection';
import { OwnListingBumpCard } from '../components/OwnListingBumpCard';
import { CarDescriptionSection } from '../components/CarDescriptionSection';
import { SimilarListings } from '../components/SimilarListings';
import { CarPhotoGallery, type CarPhotoGalleryItem } from '../components/CarPhotoGallery';
import { ListingDetailActions } from '../components/ListingDetailActions';
import { ListingIdChip } from '../components/ListingIdChip';
import { SoldListingBanner, SoldListingStamp } from '../components/SoldListingNotice';
import { ViewCountBeacon } from '../components/ViewCountBeacon';
import { VinLookupRow } from '../components/VinLookupRow';
import { SalonInfoCard } from '../components/SalonInfoCard';
import { carsApi } from '../services/carsApi';
import { getDealer } from '@/modules/dealers/views/DealerDetailView';


export async function getCar(slug: string): Promise<Car | null> {
  return carsApi.getBySlug(slug);
}

function resolveSellerPhone(car: Car): string | null {
  return car.contactPhone ?? car.dealerPhone ?? car.ownerPhone ?? null;
}

/** First name only — full "Firstname Lastname" reads as unnecessary/formal on the detail
 * page. Doesn't apply to dealerName, which is a company name, not a person's. */
function firstNameOnly(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

function resolveSellerName(car: Car, fallback: string): string {
  // Dealer listings first, and never firstNameOnly()'d — contactName is the dealer's company
  // name here (backend forces it to match dealerName), not a person's first+last name.
  if (car.dealerName) return car.dealerName;
  if (car.contactName?.trim()) return firstNameOnly(car.contactName);
  if (car.ownerName) return firstNameOnly(car.ownerName);
  return fallback;
}

function hpLabel(hp: number, unit: string): string {
  return `${hp} ${unit}`;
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

  const canonicalSlug = carListingSlug(car);
  if (slug !== canonicalSlug) {
    redirect(withLocale(locale, `/elanlar/${canonicalSlug}`));
  }

  const isSold = car.status === 'SOLD';
  // dealerSlug alone isn't enough to decide (it doesn't tell us if THIS business type is
  // publicly visible) — getDealer() itself 404s→null for anything DealerPublicService's
  // requireActive() rejects (unverified importer, deactivated/pending salon), so its result
  // is the single source of truth for whether the info card renders. Do NOT gate this on
  // car.dealerVerified — that field is narrowly salon-only (see CarResponse.java).
  const salonDealer = car.dealerSlug ? await getDealer(car.dealerSlug) : null;
  const sellerName = resolveSellerName(car, t('car.seller.private'));
  const sellerPhone = resolveSellerPhone(car);
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const listingTitle = formatListingTitle(car, {
    yearSuffix: t('car.yearSuffix'),
    km: t('listing.unit.km'),
  });

  const galleryItems: CarPhotoGalleryItem[] = (() => {
    const images: CarPhotoGalleryItem[] = car.media
      .filter((m) => m.mediaType === 'IMAGE')
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((m) => ({ id: m.id, url: m.url, kind: 'image' as const, width: m.width, height: m.height }));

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

  const marketLabel = car.marketName?.trim() || car.marketId?.trim() || null;
  const generationLabel = car.generationName?.trim() || null;
  const modificationLabel = car.modificationName?.trim() || null;
  const extras = (car.extras ?? []).map((e) => e.trim()).filter(Boolean);
  const sideHighlights = [
    car.barterPossible ? t('badge.barter') : null,
    car.creditRate != null
      ? t('car.credit.rate', { rate: String(car.creditRate) })
      : car.creditAvailable
        ? t('badge.credit')
        : null,
  ].filter(Boolean) as string[];

  const engineSummary = [
    car.engineSize ? `${car.engineSize / 1000} L` : null,
    car.horsepower ? hpLabel(car.horsepower, t('car.hp.unit')) : null,
    t(fuelTypeKey(car.fuelType)),
  ]
    .filter(Boolean)
    .join(' / ');

  const specs = [
    car.location    ? { label: t('car.location'), value: car.location } : null,
    { label: t('car.year'),         value: car.year },
    car.bodyType    ? { label: t('car.body'), value: car.bodyType } : null,
    car.color       ? { label: t('car.color'),  value: car.color } : null,
    { label: t('car.engine'), value: engineSummary },
    { label: t('car.mileage'),      value: formatMileage(car.mileage, locale, car.mileageUnit ?? 'km') },
    { label: t('car.transmission'), value: t(transmissionTypeKey(car.transmission)) },
    car.drivetrain  ? { label: t('car.drivetrain'), value: car.drivetrain } : null,
    { label: t('car.condition'),    value: t(conditionTypeKey(car.condition)) },
    { label: t('car.condition.hasHit'),   value: car.hasHit ? t('common.yes') : t('common.no') },
    { label: t('car.condition.painted'),  value: car.painted ? t('common.yes') : t('common.no') },
    { label: t('car.condition.forParts'), value: car.forParts ? t('common.yes') : t('common.no') },
    generationLabel ? { label: t('car.generation'), value: generationLabel } : null,
    modificationLabel ? { label: t('car.modification'), value: modificationLabel } : null,
    car.doors       ? { label: t('car.doors'),  value: car.doors } : null,
    car.seats       ? { label: t('car.seats'),  value: car.seats } : null,
    marketLabel     ? { label: t('car.market'), value: marketLabel } : null,
  ].filter(Boolean) as { label: string; value: string | number }[];

  const makePath = withLocale(locale, makeHubPath(car.make));
  const modelPath = withLocale(locale, modelHubPath(car.make, car.model));
  const yearPath = car.year ? withLocale(locale, yearHubPath(car.make, car.model, car.year)) : null;
  const cityPath = car.location ? withLocale(locale, cityHubPath(car.location)) : null;

  // The trail deliberately ends on the year hub (or model hub, if the car has no
  // year), not this listing: the long "2019 BMW 320 1.6 / 120 000 km" title reads
  // badly as a crumb. Every crumb therefore stays a crawlable link (see
  // docs/SEO_DEEP_DIVE.md §5.5) and `lastIsCurrent={false}` keeps `aria-current`
  // off the trailing hub.
  const crumbItems = [
    { label: t('nav.cars'), href: withLocale(locale, '/elanlar') },
    { label: car.make, href: makePath },
    { label: car.model, href: modelPath },
    ...(yearPath ? [{ label: String(car.year), href: yearPath }] : []),
  ];

  return (
    <>
      <JsonLd data={[carListingSchema(car)]} />
      <ViewCountBeacon carId={car.id} />

      <article className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Breadcrumbs
            items={crumbItems}
            ariaLabel={t('nav.breadcrumb')}
            className="mb-0"
            showHomeIcon={false}
            lastIsCurrent={false}
          />
          <ListingIdChip listingId={car.id} className="shrink-0" />
        </div>

        {isSold && (
          <SoldListingBanner
            title={t('car.sold.banner')}
            hint={t('car.sold.hint')}
            className="mb-6"
          />
        )}

        <header className="mb-6">
          {isSold && (
            <Badge variant="gray" className="mb-2 border-slate-300 bg-slate-900 text-white">
              {t('status.sold')}
            </Badge>
          )}
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
            {listingTitle}
          </h1>
        </header>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-7">
          <div className="lg:col-span-4">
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
          </div>

          {/* Right after the gallery in DOM order (not last) so mobile — which has no
              lg:grid-cols-3, so the grid falls back to one stacked column — shows contact
              info right below the photos instead of at the very bottom of the page. On
              desktop it takes the 3rd column and spans both content rows. */}
          <aside className="space-y-4 lg:col-span-3 lg:row-span-2 lg:sticky lg:top-3 lg:self-start">
            {salonDealer && (
              <SalonInfoCard
                dealer={{
                  slug: salonDealer.slug || String(salonDealer.id),
                  companyName: salonDealer.companyName,
                  logoUrl: salonDealer.logoUrl,
                  address: salonDealer.address,
                  city: salonDealer.city,
                }}
                t={t}
              />
            )}

            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <p
                  className={cn(
                    'min-w-0 truncate text-xl font-bold sm:text-2xl',
                    isSold ? 'text-gray-400 line-through decoration-slate-400' : 'text-primary-600',
                  )}
                >
                  {formatPrice(car.price, priceCurrency)}
                </p>
                <ListingDetailActions
                  carId={car.id}
                  slug={canonicalSlug}
                  title={`${car.year} ${car.make} ${car.model}`}
                />
              </div>
              {isSold ? (
                <p className="mt-1 text-sm font-semibold text-slate-700">{t('car.sold.banner')}</p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ListingDetailBadges car={car} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                {/* text-gray-500 not -400: #9ca3af on white is 2.54:1, well under WCAG AA —
                    see docs/SEO_TODO.md's color-contrast note. */}
                <p className="flex items-center gap-1 text-xs text-gray-500">
                  <EyeIcon size={14} className="shrink-0" />
                  {t('car.views.count', { count: String(car.viewCount) })}
                </p>
                {car.forParts && (
                  <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertIcon size={14} className="shrink-0" />
                    {t('badge.accidentDamaged')}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                {car.createdAt ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500">{t('car.publishedAt')}</span>
                    <time className="text-right font-medium text-gray-900" dateTime={car.createdAt}>
                      {formatDateTime(car.createdAt, localeTag)}
                    </time>
                  </div>
                ) : null}
              </div>

              {sideHighlights.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {sideHighlights.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : null}

              {/* Merged into this same card (not a separate box) — the seller/contact block
                  supplies its own top divider, and disappears together with it when the
                  viewer is the listing's own owner (see ContactSellerSection's embedded mode). */}
              {!isSold && (
                <ContactSellerSection
                  listingId={car.id}
                  sellerName={sellerName}
                  showSellerRole={false}
                  sellerPhone={sellerPhone}
                  dealerSlug={car.dealerSlug}
                  dealerVerified={car.dealerVerified}
                  dealerId={car.dealerId}
                  ownerId={car.ownerId}
                  location={car.location}
                  locationHref={cityPath}
                  embedded
                />
              )}
            </div>

            {isSold ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                <p className="font-semibold text-slate-900">{t('status.sold')}</p>
                <p className="mt-1">{t('car.sold.hint')}</p>
              </div>
            ) : null}

            {!isSold && (
              <OwnListingBumpCard
                carId={car.id}
                createdAt={car.createdAt}
                bumpedAt={car.bumpedAt}
                dealerId={car.dealerId}
                ownerId={car.ownerId}
              />
            )}

            <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card" aria-labelledby="car-specs-heading">
              <h2 id="car-specs-heading" className="mb-3 font-semibold text-gray-900">{t('car.specs')}</h2>
              <dl className="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
                {specs.map((s) => (
                  <div key={s.label}>
                    <dt className="text-xs text-gray-500">{s.label}</dt>
                    <dd className="mt-0.5 truncate font-medium text-gray-900">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>

          <div className="space-y-6 lg:col-span-4">

            {!isEmptyHtml(car.description ?? '') && (
              <CarDescriptionSection html={car.description!} />
            )}

            {car.vin && <VinLookupRow vin={car.vin} />}

            {extras.length > 0 && (
              <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card" aria-labelledby="car-extras-heading">
                <h2 id="car-extras-heading" className="mb-3 font-semibold text-gray-900">{t('car.extras')}</h2>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {extras.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-gray-700">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        <SimilarListings car={car} />
      </article>
    </>
  );
}
