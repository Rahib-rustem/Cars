import { notFound, redirect } from 'next/navigation';
import type { Car } from '@cars/types';
import {
  buildListingCardPriceRow,
  formatMileage,
  formatDateTime,
  formatListingCardTime,
  formatListingTitle,
  fuelTypeKey,
  transmissionTypeKey,
  conditionTypeKey,
  carListingSlug,
} from '@cars/shared';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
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
import { AlertIcon, CarIcon, ClockIcon, InfoIcon } from '@cars/ui/icons';
import { Badge, ListingDetailBadges, cn } from '@/design-system';
import { isEmptyHtml } from '@cars/ui/rich-text-editor/html-text';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { TruncatedText } from '@cars/ui/overlays';
import { ContactSellerSection } from '../components/ContactSellerSection';
import { OwnListingBumpCard } from '../components/OwnListingBumpCard';
import { CarDescriptionSection } from '../components/CarDescriptionSection';
import { SimilarListings } from '../components/SimilarListings';
import { CarPhotoGallery, type CarPhotoGalleryItem } from '../components/CarPhotoGallery';
import { GalleryMetaOverlay, ListingMetaRow } from '../components/GalleryMetaOverlay';
import { ListingDetailActions } from '../components/ListingDetailActions';
import { ListingIdChip } from '../components/ListingIdChip';
import { ListingCardPriceRow } from '../components/ListingCardPriceRow';
import { GalleryFavoriteOverlay } from '../components/GalleryFavoriteOverlay';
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
  const isOfficialDealer = Boolean(car.dealerOfficialRepresentative || salonDealer?.officialRepresentative || car.isOfficial);
  const sellerName = resolveSellerName(car, t('car.seller.private'));
  const sellerPhone = resolveSellerPhone(car);
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const priceRow = buildListingCardPriceRow({
    price: car.price,
    priceCurrency,
    availableByOrder: car.availableByOrder,
    orderListingsEnabled: PUBLIC_ORDER_LISTINGS_ENABLED,
    approxAzn: (formatted) => t('car.price.approxAzn', { price: formatted }),
    onRequestLabel: t('car.price.onRequest'),
  });
  const isApprox = priceRow?.isApprox ?? false;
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

  // turbo.az-style: "Bu gün, HH:mm" / "Dünən, HH:mm" for the last two calendar days,
  // otherwise a concrete date, always with the time (unlike the card grid's date-only fallback).
  const postedWhen = car.createdAt
    ? formatListingCardTime(
        car.createdAt,
        {
          todayAt: (time) => t('time.todayAt', { time }),
          yesterdayAt: (time) => t('time.yesterdayAt', { time }),
          fallback: (iso) => formatDateTime(iso, localeTag),
        },
        localeTag,
      )
    : null;
  const postedAt = postedWhen ? `${t('car.publishedAt')}: ${postedWhen}` : null;
  const viewsText = car.viewCount != null ? t('car.views.count', { count: String(car.viewCount) }) : null;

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

      {/* pb-24 on mobile only (lg:pb-8 restores the original) — reserves room for
          ContactSellerSection's fixed bottom action bar (lg:hidden) so it never covers
          the page's last content. */}
      <article className="mx-auto max-w-7xl px-4 pt-2 pb-24 sm:px-6 lg:pt-1 lg:pb-8">
        <div className="mb-2 flex items-center justify-between gap-2 lg:mb-1">
          <Breadcrumbs
            items={crumbItems}
            ariaLabel={t('nav.breadcrumb')}
            className="mb-0 min-w-0 flex-1"
            showHomeIcon={false}
            lastIsCurrent={false}
            moreLabel={t('nav.breadcrumbMore')}
          />
          <ListingIdChip listingId={car.id} />
        </div>

        {isSold && (
          <SoldListingBanner
            title={t('car.sold.banner')}
            hint={t('car.sold.hint')}
            className="mb-6"
          />
        )}

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-7 lg:gap-8">
          <div className="lg:col-span-4">
            {/* Desktop: title sits immediately above the photo. View count /
                posted date live on the photo (full labels, top-right) — see
                ListingMetaRow. On mobile this header is hidden; the title copy
                is right after the gallery, and the compact overlay is top-left. */}
            <header className="mb-1 hidden lg:block">
              {isSold && (
                <Badge variant="gray" className="mb-1 border-slate-300 bg-slate-900 text-white">
                  {t('status.sold')}
                </Badge>
              )}
              <div className="flex items-center gap-2">
                <h1 className="min-w-0 text-lg font-bold text-gray-900 sm:text-xl">{listingTitle}</h1>
                {car.hasHit && <AccidentStatus label={t('badge.accidentDamaged')} />}
              </div>
            </header>

            <div
              className={cn(isSold && '[&_img]:grayscale [&_video]:grayscale')}
              // Same cap as ListingPhotoGallery's hero.
              style={{
                ['--hero-h' as string]: 'clamp(320px, 34vw, 480px)',
                width: 'min(100%, calc(var(--hero-h) * 1.5), 640px)',
              }}
            >
              {galleryItems.length > 0 ? (
                <div className="relative min-h-[var(--hero-h)]">
                  <CarPhotoGallery
                    items={galleryItems}
                    alt={`${car.year} ${car.make} ${car.model}`}
                    overlay={
                      car.availableByOrder ? (
                        <div className="pointer-events-none absolute left-3 bottom-3 z-[2]">
                          <span className="inline-flex items-center rounded-md bg-purple-950/85 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm border border-purple-400/30">
                            {t('badge.order')}
                          </span>
                        </div>
                      ) : null
                    }
                  />
                  <GalleryMetaOverlay viewCount={car.viewCount} postedAt={postedWhen} />
                  <GalleryFavoriteOverlay carId={car.id} />
                  <ListingMetaRow viewsText={viewsText} postedAt={postedAt} />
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
                  {car.availableByOrder && (
                    <div className="pointer-events-none absolute left-3 bottom-3 z-20">
                      <span className="inline-flex items-center rounded-md bg-purple-950/85 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-sm border border-purple-400/30">
                        {t('badge.order')}
                      </span>
                    </div>
                  )}
                  <GalleryMetaOverlay viewCount={car.viewCount} postedAt={postedWhen} />
                  <GalleryFavoriteOverlay carId={car.id} />
                  <ListingMetaRow viewsText={viewsText} postedAt={postedAt} />
                  {isSold && <SoldListingStamp stamp={t('car.sold.stamp')} />}
                </div>
              )}
            </div>

            {/* Mobile-only duplicate of the header above — hidden at lg: and up, where the
                desktop copy already covers it. Kept as one identical block (not reordered
                via CSS) so the always-visible desktop header never risks a layout side effect
                from this change. */}
            <header className="mt-1.5 lg:hidden">
              {isSold && (
                <Badge variant="gray" className="mb-2 border-slate-300 bg-slate-900 text-white">
                  {t('status.sold')}
                </Badge>
              )}
              <div className="flex items-center gap-2">
                <h1 className="min-w-0 text-lg font-bold text-gray-900">{listingTitle}</h1>
                {car.hasHit && <AccidentStatus label={t('badge.accidentDamaged')} />}
              </div>
            </header>
          </div>

          {/* Right after the gallery in DOM order (not last) so mobile — which has no
              lg:grid-cols-3, so the grid falls back to one stacked column — shows contact
              info right below the photos instead of at the very bottom of the page. On
              desktop it takes the 3rd column and spans both content rows. */}
          <aside className="space-y-2.5 overflow-visible lg:col-span-3 lg:row-span-2 lg:sticky lg:top-3 lg:space-y-4 lg:self-start">
            <div className="rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-card sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  {car.availableByOrder && !isSold && (
                    <div className="mb-2 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200/80 bg-indigo-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-900 shadow-2xs">
                        <ClockIcon size={13} className="shrink-0 text-indigo-600" />
                        <span>{t('badge.order')}</span>
                        <span
                          tabIndex={0}
                          role="note"
                          aria-label={
                            isOfficialDealer
                              ? t('car.price.officialOrderNotice')
                              : t('car.price.orderNotice')
                          }
                          className="group/order-info relative ml-0.5 inline-flex cursor-help items-center justify-center text-indigo-500 transition-colors hover:text-indigo-800 focus:outline-hidden"
                        >
                          <InfoIcon size={14} className="shrink-0" />
                          <span
                            role="tooltip"
                            className={cn(
                              'pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2',
                              'w-max max-w-xs rounded-lg bg-slate-900 px-2.5 py-1.5',
                              'text-center text-xs font-medium leading-snug text-white shadow-lg',
                              'opacity-0 transition-opacity duration-150 group-hover/order-info:opacity-100 group-focus-within/order-info:opacity-100',
                              'after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-4',
                              'after:border-transparent after:border-t-slate-900',
                            )}
                          >
                            {isOfficialDealer
                              ? t('car.price.officialOrderNotice')
                              : t('car.price.orderNotice')}
                          </span>
                        </span>
                      </span>
                    </div>
                  )}
                  <div
                    className={cn(
                      'relative w-fit max-w-full self-start',
                      isApprox && !isSold && 'group/price',
                    )}
                    tabIndex={isApprox && !isSold ? 0 : undefined}
                  >
                    <ListingCardPriceRow
                      foreignAmount={priceRow?.foreignAmount}
                      foreignCurrency={priceRow?.foreignCurrency}
                      primaryLabel={priceRow?.primaryLabel ?? t('car.price.onRequest')}
                      primaryClassName={cn(
                        'text-xl sm:text-2xl',
                        isSold
                          ? 'text-gray-400 line-through decoration-slate-400'
                          : 'text-primary-600',
                        isApprox && !isSold && 'cursor-help',
                      )}
                      foreignClassName="text-sm font-semibold sm:text-base"
                      foreignSymbolClassName="text-sm sm:text-base"
                    />
                    {isApprox && !isSold && (
                      <span
                        role="tooltip"
                        className={cn(
                          'pointer-events-none absolute bottom-full right-0 z-50 mb-1.5',
                          'whitespace-nowrap rounded-md bg-slate-900 px-2 py-1',
                          'text-[11px] font-medium leading-none text-white shadow-lg',
                          'opacity-0 transition-opacity duration-150 group-hover/price:opacity-100 group-focus-within/price:opacity-100',
                          'after:absolute after:top-full after:right-3 after:border-4',
                          'after:border-transparent after:border-t-slate-900',
                        )}
                      >
                        {t('car.price.estimated')}
                      </span>
                    )}
                  </div>
                </div>
                <ListingDetailActions
                  carId={car.id}
                  slug={canonicalSlug}
                  title={`${car.year} ${car.make} ${car.model}`}
                />
              </div>
              {isSold ? (
                <p className="mt-1 text-sm font-semibold text-slate-700">{t('car.sold.banner')}</p>
              ) : null}

              <div
                data-testid="listing-detail-badges"
                className="mt-2 flex flex-wrap items-center gap-2 empty:hidden sm:mt-3"
              >
                <ListingDetailBadges car={car} />
              </div>

              {/* forParts alert — orthogonal to where view-count/posted-date live
                  (gallery overlay), so it shows the same way everywhere. */}
              {car.forParts && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-3">
                  <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                    <AlertIcon size={14} className="shrink-0" />
                    {t('badge.accidentDamaged')}
                  </p>
                </div>
              )}

              {sideHighlights.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-2 sm:mt-4">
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
                  isOfficial={car.isOfficial}
                  dealerId={car.dealerId}
                  ownerId={car.ownerId}
                  location={car.location}
                  locationHref={cityPath}
                  embedded
                />
              )}
            </div>

            {salonDealer && (
              <SalonInfoCard
                dealer={{
                  slug: salonDealer.slug || String(salonDealer.id),
                  companyName: salonDealer.companyName,
                  logoUrl: salonDealer.logoUrl,
                  address: salonDealer.address,
                  city: salonDealer.city,
                  description: salonDealer.description,
                  tagline: salonDealer.tagline,
                  workingHours: salonDealer.workingHours,
                  activeListingCount: salonDealer.activeListingCount,
                  businessType: salonDealer.businessType,
                }}
                official={isOfficialDealer}
                t={t}
              />
            )}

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

            <section className="overflow-visible rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-6" aria-labelledby="car-specs-heading">
              <h2 id="car-specs-heading" className="mb-3 font-semibold text-gray-900">{t('car.specs')}</h2>
              <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5 text-sm sm:gap-x-4 sm:gap-y-3">
                {specs.map((s) => (
                  <div key={s.label} className="min-w-0">
                    <dt className="text-xs text-gray-500">{s.label}</dt>
                    <dd className="mt-0.5 font-medium text-gray-900">
                      <TruncatedText text={String(s.value)} expandLabel={t('car.specs.showFull')} />
                    </dd>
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
              <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-6" aria-labelledby="car-extras-heading">
                <h2 id="car-extras-heading" className="mb-3 font-semibold text-gray-900">{t('car.extras')}</h2>
                {/* grid-cols-2 unconditionally: the original was grid-cols-1 sm:grid-cols-2 —
                    already 2 columns from 640px up, so this only fixes mobile's single-column
                    waste and is a no-op at sm: and up (tablet/desktop stay pixel-identical). */}
                <ul className="grid grid-cols-2 gap-2">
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

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-sm font-medium text-gray-700">
          <AlertIcon size={18} className="shrink-0 text-amber-600" />
          <p>{t('car.safety.depositWarning')}</p>
        </div>
      </article>
    </>
  );
}

function AccidentStatus({ label }: { label: string }) {
  return (
    <details className="group relative shrink-0">
      <summary
        className="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-full text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 [&::-webkit-details-marker]:hidden"
        aria-label={label}
      >
        <AlertIcon size={17} />
      </summary>
      <span className="absolute right-0 top-8 z-20 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white shadow-lg">
        {label}
      </span>
    </details>
  );
}
