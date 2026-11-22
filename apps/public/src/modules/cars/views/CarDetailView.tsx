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
import { PUBLIC_ORDER_LISTINGS_ENABLED, PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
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
import { AlertIcon, CarIcon, CheckIcon, EyeIcon, GlobeIcon, PercentIcon, RefreshIcon, ShieldIcon } from '@cars/ui/icons';
import { StarburstBadge, RibbonBadge } from '@cars/ui/listing-badges';
import { Badge, ListingDetailBadges, cn } from '@/design-system';
import { isEmptyHtml } from '@cars/ui/rich-text-editor/html-text';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { TruncatedText } from '@cars/ui/overlays';
import { ContactSellerSection } from '../components/ContactSellerSection';
import { SellerContactBar } from '../components/SellerContactBar';
import { DealerContactBar } from '../components/DealerContactBar';
import { OwnListingBumpCard } from '../components/OwnListingBumpCard';
import { CarDescriptionSection } from '../components/CarDescriptionSection';
import { SimilarListings } from '../components/SimilarListings';
import { CarPhotoGallery, type CarPhotoGalleryItem } from '../components/CarPhotoGallery';
import { ListingMetaRow } from '../components/GalleryMetaOverlay';
import { ListingDetailActions } from '../components/ListingDetailActions';
import { ListingIdChip } from '../components/ListingIdChip';
import { ListingPriceDisplay } from '../components/ListingPriceDisplay';
import { GalleryActionsOverlay } from '../components/GalleryActionsOverlay';
import { SoldListingBanner, SoldListingStamp } from '../components/SoldListingNotice';
import { ViewCountBeacon } from '../components/ViewCountBeacon';
import { VinLookupRow } from '../components/VinLookupRow';
import { SalonInfoCard } from '../components/SalonInfoCard';
import { carsApi } from '../services/carsApi';
import { getDealer } from '@/modules/dealers/views/DealerDetailView';
import { OrderPriceBreakdownBlock } from '@/modules/customs/components/OrderPriceInfo';
import { orderTotalAzn } from '@/modules/customs/lib/orderExtraCosts';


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
  // requireActive() rejects (unverified dealer, deactivated/pending salon), so its result
  // is the single source of truth for whether the info card renders. Do NOT gate this on
  // car.dealerVerified — that field is narrowly salon-only (see CarResponse.java).
  const salonDealer = car.dealerSlug ? await getDealer(car.dealerSlug) : null;
  // Official for THIS listing's make (backend: live official dealer + an active grant for the
  // make). Not the dealer-wide flag — before 2026-11-14 an official BMW dealer's Toyota showed
  // the "Rəsmi nümayəndə" seal too.
  const isOfficialDealer = Boolean(car.dealerOfficialRepresentative || car.isOfficial);
  // Same precedence as the card-level isSalonBadgeActive (packages/shared/listing-badges):
  // official and by-order both take priority over the plain Salon sticker. Previously this
  // never showed on the detail page at all (SalonInfoCard covered the identity instead) —
  // istifadəçi: "detailsdə Salon talonu da görünsün", so it's added as a gallery overlay
  // sticker too now, same spot as Sifarişlə's.
  const showSalonBadge =
    PUBLIC_SHOWROOM_PROGRAM_ENABLED && Boolean(salonDealer) && !isOfficialDealer && !car.availableByOrder;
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
    orderTotalAzn: orderTotalAzn(car),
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
  const marketLabelWithFlag = marketLabel
    ? [marketFlag(car.marketId), marketLabel].filter(Boolean).join(' ')
    : null;
  const generationLabel = car.generationName?.trim() || null;
  const modificationLabel = car.modificationName?.trim() || null;
  const extras = (car.extras ?? []).map((e) => e.trim()).filter(Boolean);
  // Each its own icon + color (emerald/amber), matching how the card grid already tells
  // barter and credit apart — istifadəçi: "bunlar eyni görünür, fərqli formada necə göstərə
  // bilərik" — a bare pair of identical orange pills made them hard to tell apart at a glance.
  const sideHighlights = [
    // Blue, not green — istifadəçi: "yaşıl rəng uyğun deyil, success info xatırladır, bu
    // informasiya xarakterlidir" — matches the Badge component's own 'blue' variant (same
    // tone TrustBadges' market badge already uses) rather than a positive/success color.
    car.barterPossible
      ? { key: 'barter', label: t('badge.barter'), icon: RefreshIcon, surface: 'bg-blue-50 text-blue-700' }
      : null,
    car.creditRate != null || car.creditAvailable
      ? {
          key: 'credit',
          label: car.creditRate != null ? t('car.credit.rate', { rate: String(car.creditRate) }) : t('badge.credit'),
          icon: PercentIcon,
          surface: 'bg-amber-50 text-amber-700',
        }
      : null,
  ].filter(Boolean) as { key: string; label: string; icon: typeof RefreshIcon; surface: string }[];

  // Whether the price card has anything to show on mobile besides the
  // (desktop-only) price+actions row and the (now-hidden-on-mobile)
  // ContactSellerSection identity block — if none of these apply, the card
  // would otherwise render as an empty bordered box between the header's
  // meta line and the specs section below. ListingDetailBadges renders
  // nothing on the detail page except a VIN-verified badge (every other
  // flag it's given is forced off — see that component) — vinVerified is
  // the one real signal from it worth checking here.
  // By-order listings: what the price includes (customs / shipping) — one line under the price,
  // figures behind the info icon next to it. A sold car no longer needs it.
  const showOrderPriceInfo = car.availableByOrder && !isSold;
  const hasMobileCardContent =
    isSold || Boolean(car.vinVerified) || car.forParts || sideHighlights.length > 0;

  const engineSummary = [
    car.engineSize ? `${car.engineSize / 1000} L` : null,
    car.horsepower ? hpLabel(car.horsepower, t('car.hp.unit')) : null,
    t(fuelTypeKey(car.fuelType)),
  ]
    .filter(Boolean)
    .join(' / ');

  const specs = [
    // By-order cars are not in a city yet — the source writes "Xaricdən gətirilir" here.
    car.availableByOrder ? { label: t('car.location'), value: t('order.price.cityAbroad') }
      : car.location ? { label: t('car.location'), value: car.location } : null,
    { label: t('car.year'),         value: car.year },
    car.bodyType    ? { label: t('car.body'), value: car.bodyType } : null,
    car.color       ? { label: t('car.color'),  value: car.color } : null,
    { label: t('car.engine'), value: engineSummary },
    car.batteryCapacity ? { label: t('car.battery'), value: `${car.batteryCapacity} ${t('listing.unit.kwh')}` } : null,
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
    marketLabel     ? { label: t('car.market'), value: marketLabelWithFlag ?? marketLabel } : null,
  ].filter(Boolean) as { label: string; value: string | number }[];

  // Large-classifieds style: "Bu gün, HH:mm" / "Dünən, HH:mm" for the last two calendar days,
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
                posted date live on the photo (full labels, top-left) — see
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

            {/* Breaks the gallery out of the article's own px-4 edge padding on mobile only
                (istifadəçi: "mobil veb image carusel ... full screen size edək") — the classic
                "full-bleed" margin trick, keyed to the viewport rather than this element's own
                width so it doesn't depend on measuring the parent's padding. display:contents
                at sm: and up removes this wrapper from layout entirely, so tablet/desktop keep
                today's contained, width-capped gallery unchanged. */}
            <div
              className="sm:contents"
              style={{ marginLeft: 'calc(50% - 50vw)', marginRight: 'calc(50% - 50vw)' }}
            >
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
                      <>
                        {car.availableByOrder ? (
                          <div className="pointer-events-none absolute left-3 bottom-3 z-[2]">
                            <StarburstBadge label={t('badge.order')} className="bg-yellow-400 text-gray-900" />
                          </div>
                        ) : null}
                        {showSalonBadge ? (
                          <div className="pointer-events-none absolute left-3 bottom-3 z-[2]">
                            <RibbonBadge label={t('badge.showroom')} className="bg-indigo-600" />
                          </div>
                        ) : null}
                      </>
                    }
                  />
                  <GalleryActionsOverlay
                    carId={car.id}
                    shareSlug={canonicalSlug}
                    shareTitle={`${car.year} ${car.make} ${car.model}`}
                  />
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
                      <StarburstBadge label={t('badge.order')} className="bg-yellow-400 text-gray-900" />
                    </div>
                  )}
                  {showSalonBadge && (
                    <div className="pointer-events-none absolute left-3 bottom-3 z-20">
                      <RibbonBadge label={t('badge.showroom')} className="bg-indigo-600" />
                    </div>
                  )}
                  <GalleryActionsOverlay
                    carId={car.id}
                    shareSlug={canonicalSlug}
                    shareTitle={`${car.year} ${car.make} ${car.model}`}
                  />
                  <ListingMetaRow viewsText={viewsText} postedAt={postedAt} />
                  {isSold && <SoldListingStamp stamp={t('car.sold.stamp')} />}
                </div>
              )}
            </div>
            </div>

            {/* Mobile header — hidden at lg: and up, where the desktop copy above covers it.
                8px under the gallery (app's AppSpacing.xs). The title takes ALL the row
                except the price tag's natural width (price is shrink-0, never widened),
                and caps at 2 lines with an ellipsis — same as the app's maxLines: 2. */}
            <header className="mt-2 lg:hidden">
              {isSold && (
                <Badge variant="gray" className="mb-2 border-slate-300 bg-slate-900 text-white">
                  {t('status.sold')}
                </Badge>
              )}
              <div className="flex items-start gap-2">
                {/* pt-0.5 nudges the title just off the row top so it sits a hair
                    below the price tag (which rides up) — app's visual balance. */}
                <div className="flex min-w-0 flex-1 items-start gap-1 pt-0.5">
                  {/* 16px/700 — matches the app's titleMedium+w700. */}
                  <h1 className="line-clamp-2 min-w-0 flex-1 text-base font-bold leading-snug text-gray-900">
                    {listingTitle}
                  </h1>
                  {car.hasHit && <AccidentStatus label={t('badge.accidentDamaged')} />}
                </div>
                <ListingPriceDisplay
                  priceRow={priceRow}
                  isApprox={isApprox}
                  isSold={isSold}
                  t={t}
                  variant="tag"
                  className="shrink-0"
                />
              </div>
              {/* Mobile: "Qiymət nədən ibarətdir" right under the price tag (desktop: in the card). */}
              {showOrderPriceInfo ? <OrderPriceBreakdownBlock car={car} className="mt-1 lg:hidden" /> : null}
              {/* View count + posted date + report, all on one line, right under
                  the title — as high on the page as it can go, not buried in the
                  price card below (which pushed it down under badges/highlights
                  and gave it its own bordered box, reading as its own leftover
                  section). No divider/section padding here on purpose: it's a
                  continuation of the header, not a separate block. */}
              {(car.viewCount != null || postedWhen) && (
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500">
                    {car.viewCount != null && (
                      <span className="flex shrink-0 items-center gap-1">
                        <EyeIcon size={15} className="shrink-0" />
                        {car.viewCount}
                      </span>
                    )}
                    {car.viewCount != null && postedWhen && <span aria-hidden>·</span>}
                    {postedWhen && <span className="truncate">{postedWhen}</span>}
                  </div>
                  <ListingDetailActions carId={car.id} />
                </div>
              )}
            </header>
          </div>

          {/* Right after the gallery in DOM order (not last) so mobile — which has no
              lg:grid-cols-3, so the grid falls back to one stacked column — shows contact
              info right below the photos instead of at the very bottom of the page. On
              desktop it takes the 3rd column and spans both content rows. */}
          <aside className="space-y-2.5 overflow-visible lg:col-span-3 lg:row-span-2 lg:sticky lg:top-3 lg:space-y-4 lg:self-start">
            {/* The boxed-card look (border/background/padding) only appears on
                mobile when there's actually something to show inside it —
                otherwise, for the common case (private seller, no VIN badge,
                no accident, no barter/credit highlight), this rendered as an
                empty bordered pill between the header and the specs section.
                Desktop always gets the box: the price+actions row above is
                desktop-only and always has content. */}
            <div className={hasMobileCardContent
              ? 'rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-card sm:p-6'
              : 'lg:rounded-xl lg:border lg:border-gray-100 lg:bg-white lg:p-6 lg:shadow-card'
            }>
              {/* Desktop: price + secondary actions ride the top of the card. On mobile the
                  price is on the title row above and "report" drops to the card footer. */}
              <div className="hidden items-center justify-between gap-3 lg:flex">
                <div className="flex min-w-0 items-center gap-1.5 self-start">
                  <ListingPriceDisplay
                    priceRow={priceRow}
                    isApprox={isApprox}
                    isSold={isSold}
                    t={t}
                  />
                </div>
                <ListingDetailActions carId={car.id} />
              </div>
              {showOrderPriceInfo ? <OrderPriceBreakdownBlock car={car} className="mt-3 hidden lg:block" /> : null}
              {isSold ? (
                <p className="mt-1 text-sm font-semibold text-slate-700 lg:mt-1">{t('car.sold.banner')}</p>
              ) : null}

              <div
                data-testid="listing-detail-badges"
                className="mt-2 flex flex-wrap items-center gap-2 empty:hidden sm:mt-3"
              >
                <ListingDetailBadges car={car} />
              </div>

              {sideHighlights.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-2 sm:mt-4">
                  {sideHighlights.map(({ key, label, icon: Icon, surface }) => (
                    <span
                      key={key}
                      className={cn(
                        'flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold lg:text-sm lg:font-medium',
                        surface,
                      )}
                    >
                      <Icon size={12} className="shrink-0" />
                      {label}
                    </span>
                  ))}
                </div>
              ) : null}

              {/* Merged into this same card (not a separate box) — the seller/contact block
                  supplies its own top divider, and disappears together with it when the
                  viewer is the listing's own owner (see ContactSellerSection's embedded mode). */}
              {!isSold && !salonDealer && (
                <ContactSellerSection
                  listingId={car.id}
                  listingTitle={`${car.year} ${car.make} ${car.model}`}
                  sellerName={sellerName}
                  showSellerRole={false}
                  sellerPhone={sellerPhone}
                  dealerId={car.dealerId}
                  ownerId={car.ownerId}
                  location={car.location}
                  locationHref={cityPath}
                  memberSince={car.ownerCreatedAt}
                  activeListingCount={car.ownerActiveListingCount}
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
                actions={!isSold ? (
                  <ContactSellerSection
                    listingId={car.id}
                    listingTitle={`${car.year} ${car.make} ${car.model}`}
                    sellerName={sellerName}
                    showSellerRole={false}
                    sellerPhone={sellerPhone}
                    dealerId={car.dealerId}
                    ownerId={car.ownerId}
                    location={car.location}
                    locationHref={cityPath}
                    embedded
                  />
                ) : null}
              />
            )}

            {/* Mobile-only fixed bottom bar (lg:hidden internally) — replaces the old
                ContactSellerSection-embedded bar. Exactly one of these two mounts per page,
                mirroring the salonDealer branch above, so there's never a double fixed bar. */}
            {!isSold && !salonDealer && (
              <SellerContactBar
                listingId={car.id}
                listingTitle={`${car.year} ${car.make} ${car.model}`}
                sellerName={sellerName}
                ownerId={car.ownerId}
                location={car.location}
                memberSince={car.ownerCreatedAt}
                activeListingCount={car.ownerActiveListingCount}
              />
            )}
            {!isSold && salonDealer && (
              <DealerContactBar
                listingId={car.id}
                listingTitle={`${car.year} ${car.make} ${car.model}`}
                dealerId={car.dealerId}
                dealerSlug={salonDealer.slug || String(salonDealer.id)}
                dealerName={salonDealer.companyName}
                dealerLogoUrl={salonDealer.logoUrl}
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
                status={car.status}
                dealerId={car.dealerId}
                ownerId={car.ownerId}
              />
            )}

            <section className="overflow-visible rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-6" aria-labelledby="car-specs-heading">
              {/* Text sizes below track the mobile app (labelSmall / bodyMedium+w600),
                  with lg: overrides that keep the desktop card unchanged. */}
              <h2 id="car-specs-heading" className="mb-3 text-base font-bold text-gray-900">{t('car.specs')}</h2>
              {/* Top row of the specs card, not next to price (istifadəçi: "etibarlı
                  nişanları texniki xüsusiyyətlərin ən üst rowda olmalıdır, user sectionda
                  yox") — these are condition/trust facts, so they belong with the rest of
                  the spec facts, not the price/contact block above. */}
              <div className="mb-3 flex flex-wrap items-center gap-2 empty:hidden">
                <TrustBadges car={car} t={t} />
              </div>
              {/* forParts alert lives with the rest of the condition facts now, not up by
                  the title — istifadəçi: "bu Texniki xüsusiyyətlər sectionda olmalıdır",
                  flagged after seeing it sit apart from (and visually contradict) the
                  Qəzasız/Rənglənməyib badges just above, which only know to hide themselves
                  for a forParts listing because they're in the same section as this alert. */}
              {car.forParts && (
                // warning (amber), not red — matches AccidentStatus's own color — istifadəçi:
                // "Qəzalıdır və iconun warning color et".
                <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 rounded-lg bg-warning-50 px-3 py-2">
                  <p className="flex items-center gap-1 text-xs font-medium text-warning-600">
                    <AlertIcon size={14} className="shrink-0" />
                    {t('car.condition.forParts')}
                  </p>
                  <span className="text-xs text-gray-500">{t('car.condition.forParts.hint')}</span>
                </div>
              )}
              <dl className="grid grid-cols-3 gap-x-3 gap-y-2.5 text-sm sm:gap-x-4 sm:gap-y-3">
                {specs.map((s) => (
                  <div key={s.label} className="min-w-0">
                    <dt className="text-[11px] font-medium text-gray-500 lg:text-xs lg:font-normal">{s.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-gray-900 lg:text-base lg:font-medium">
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
                <h2 id="car-extras-heading" className="mb-3 text-base font-bold text-gray-900">{t('car.extras')}</h2>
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
      </article>
    </>
  );
}

/** Icon + hover tooltip, not a standing red "Qəzalı" label — matches how listing feature
 * badges already reveal their text (see BadgeTooltip in packages/ui/listing-badges) and how
 * other marketplaces (OLX, AutoTrader, and large local classifieds) flag accident history: a small disclosure
 * icon, not a loud red word up front. Amber/warning, not red — accidentDamaged (hasHit) is a
 * disclosure flag, not as severe as "forParts" (the one badge that keeps solid red elsewhere
 * in the app) — istifadəçi: "qəzalı qırmızı yazmayaq, nida iconu göstərək, hover etdikdə söz
 * görünsün, araşdır popular platformalar necə edir". group-focus-within added on top of the
 * existing hover-only BadgeTooltip pattern so keyboard users can reach it too. */
/** Positive-framing trust signals (istifadəçi sent a reference from another platform:
 * "Qəzasız", "Rənglənməyib", market, "VİN yoxlanılıb" pills) — all four fields already
 * exist on Car (hasHit, painted, marketName, vinVerified), no backend work needed. Only
 * shown when true/present — an absent badge reads as "not disclosed", not "bad", so this
 * never renders a negative pill itself; the amber AccidentStatus icon above still owns
 * the hasHit=true case. Reuses the shared Badge component's own color variants instead of
 * one-off classes. */
// Keyed by vehicle-catalog.json's fixed market ids (backend/src/main/resources/data/
// vehicle-catalog.json), not the name text, since that's the one stable identifier —
// istifadəçi: "ölkəni göstərəndə ölkəyə məxsus bayrağı da göstərək". "Avropa" gets the EU
// flag (not a single country) per istifadəçi's own call. "Digər"/"Rəsmi diler" (9/7) aren't
// countries, so they're deliberately left out — those fall back to the plain globe icon.
const MARKET_FLAGS: Record<string, string> = {
  '1': '🇺🇸', // Amerika
  '2': '🇪🇺', // Avropa
  '4': '🇯🇵', // Yaponiya
  '5': '🇰🇷', // Koreya
  '6': '🇦🇪', // Dubay
  '8': '🇷🇺', // Rusiya
  '42': '🇨🇳', // Çin
};

function marketFlag(marketId?: string | null): string | null {
  return marketId ? (MARKET_FLAGS[marketId] ?? null) : null;
}

function TrustBadges({ car, t }: { car: Car; t: Awaited<ReturnType<typeof getServerT>> }) {
  // forParts ("Qəzalıdır / Təmirə ehtiyacı var") already tells the buyer this listing isn't
  // in sellable condition — showing "Qəzasız"/"Rənglənməyib" next to that reads as a direct
  // contradiction regardless of the independent hasHit/painted values underneath (istifadəçi
  // flagged exactly this: a forParts listing whose specs still showed both green badges).
  const showConditionBadges = !car.forParts;
  return (
    <>
      {showConditionBadges && !car.hasHit && (
        <Badge variant="green" icon={<CheckIcon size={12} />}>{t('car.trust.noHit')}</Badge>
      )}
      {showConditionBadges && !car.painted && (
        <Badge variant="green" icon={<CheckIcon size={12} />}>{t('car.trust.notPainted')}</Badge>
      )}
      {car.marketName && (
        <Badge
          variant="blue"
          icon={
            marketFlag(car.marketId) ? (
              <span aria-hidden className="text-sm leading-none">{marketFlag(car.marketId)}</span>
            ) : (
              <GlobeIcon size={12} />
            )
          }
        >
          {t('car.trust.market', { market: car.marketName })}
        </Badge>
      )}
      {car.vinVerified && (
        <Badge variant="gray" icon={<ShieldIcon size={12} />}>{t('car.trust.vinVerified')}</Badge>
      )}
    </>
  );
}

function AccidentStatus({ label }: { label: string }) {
  return (
    <span className="group/accident relative inline-flex shrink-0">
      <span
        tabIndex={0}
        aria-label={label}
        className="flex h-7 w-7 cursor-default items-center justify-center rounded-full text-warning-600 transition-colors hover:bg-warning-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning-500"
      >
        <AlertIcon size={17} />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-8 z-20 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/accident:opacity-100 group-focus-within/accident:opacity-100"
      >
        {label}
      </span>
    </span>
  );
}
