package com.cars.car;

import com.cars.ai.ListingModerationService;
import com.cars.common.SlugService;
import com.cars.content.FrontendRevalidateService;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.ListingHtmlSanitizer;
import com.cars.common.PersonNameGuard;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.ListingMediaLimits;
import com.cars.media.MediaService;
import com.cars.media.MediaType;
import com.cars.notification.NotificationService;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.dto.ListingCatalogDisplay;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Slf4j
public class CarService {

    private final CarRepository carRepository;
    private final DealerRepository dealerRepository;
    private final UserRepository userRepository;
    private final CarMediaRepository carMediaRepository;
    private final MediaService mediaService;
    private final SlugService slugService;
    private final NotificationService notificationService;
    private final ListingModerationService listingModerationService;
    private final FrontendRevalidateService frontendRevalidateService;
    private final ListingAbuseGuard listingAbuseGuard;
    private final VehicleCatalogService vehicleCatalogService;
    private final com.cars.customs.CustomsDutyRecalculator customsDutyRecalculator;
    private final com.cars.analytics.ListingStatsRecorder listingStatsRecorder;
    private final com.cars.dealer.DealerAccessService dealerAccessService;
    private final com.cars.dealer.DealerBrandAuthorizationRepository dealerBrandAuthorizationRepository;
    private final org.springframework.transaction.PlatformTransactionManager transactionManager;

    /** Match public `PUBLIC_ORDER_LISTINGS_ENABLED` — hide/reject by-order listings while MVP. */
    @Value("${app.product.order-listings-enabled:false}")
    private boolean orderListingsEnabled;

    @Transactional(readOnly = true)
    public Page<CarResponse> getCars(
            Long id,
            String make, String model, Integer yearMin, Integer yearMax,
            BigDecimal priceMin, BigDecimal priceMax,
            Integer mileageMin, Integer mileageMax,
            FuelType fuelType, Transmission transmission, CarCondition condition,
            String bodyType, String location,
            Boolean availableByOrder, Boolean creditAvailable, Boolean barterPossible,
            String color, String drivetrain,
            Integer engineSizeMin, Integer engineSizeMax,
            Integer horsepowerMin, Integer horsepowerMax,
            Integer seats, String marketId, String sellerType,
            java.util.List<String> extras,
            Boolean hasHit, Boolean painted, Boolean forParts,
            Boolean vinVerified, Integer doors,
            Pageable pageable
    ) {
        Boolean orderFilter = orderListingsEnabled ? availableByOrder : Boolean.FALSE;
        java.util.List<java.util.List<String>> extraGroups =
                extras == null || extras.isEmpty()
                        ? null
                        : vehicleCatalogService.extraSearchAliases(extras);
        Integer engineMin = engineSizeMin;
        Integer engineMax = engineSizeMax;
        Specification<Car> spec = CarSpecification.filter(
                id,
                make, model, yearMin, yearMax, priceMin, priceMax,
                mileageMin, mileageMax,
                fuelType, transmission, condition, bodyType, location,
                orderFilter, creditAvailable, barterPossible,
                color, drivetrain, engineMin, engineMax,
                horsepowerMin, horsepowerMax, seats, marketId, sellerType, extraGroups,
                hasHit, painted, forParts, vinVerified, doors,
                CarStatus.ACTIVE
        );
        return carRepository.findAll(spec, pageable)
                .map(car -> CarResponse.from(car).maskContactPhones());
    }

    @Transactional
    public CarResponse getCarBySlug(String slug) {
        return getCarBySlug(slug, null);
    }

    @Transactional
    public CarResponse getCarBySlug(String slug, User viewer) {
        Car car = carRepository.findBySlug(slug).orElse(null);
        if (car == null) {
            Long idFromSlug = slugService.extractCarIdFromSlug(slug);
            if (idFromSlug != null) {
                car = carRepository.findById(idFromSlug).orElse(null);
            }
        }
        if (car == null) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "slug", slug);
        }
        requirePubliclyVisible(car);
        ensureCanonicalSlug(car);
        boolean privileged = viewer != null
                && (dealerAccessService.canWorkOn(car, viewer.getId()) || viewer.getRole() == com.cars.user.Role.ADMIN);
        // View counting happens via a separate client-fired call (recordView) instead of
        // here — this fetch is cached server-side for up to 60s (see serverApiGet), so
        // counting on every call to this method would silently stop working (and did)
        // whenever the cache serves a repeat visit without re-hitting the backend at all.
        return toDetailResponse(car, privileged);
    }

    /** Real, unmasked phone for the "Göstər"/reveal button — same fallback order as the
     * frontend's old client-side resolveSellerPhone() (listing snapshot, then dealer, then
     * private-owner). Rate limiting against bulk harvesting lives at the caller
     * (CarController + ContactRevealRateLimiter), not here — this method only enforces that
     * the listing itself is visible to this viewer. */
    @Transactional(readOnly = true)
    public String revealContactPhone(Long id, User viewer) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        boolean privileged = viewer != null
                && (dealerAccessService.canWorkOn(car, viewer.getId()) || viewer.getRole() == com.cars.user.Role.ADMIN);
        if (!isPubliclyVisible(car.getStatus()) && !privileged) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id);
        }
        String phone = contactPhoneOf(car);
        // The dealer's analytics count buyers asking for the number — not the owner or an admin.
        if (phone != null && !privileged) {
            listingStatsRecorder.phoneReveal(id);
        }
        return phone;
    }

    private static String contactPhoneOf(Car car) {
        if (car.getContactPhone() != null && !car.getContactPhone().isBlank()) {
            return car.getContactPhone();
        }
        if (car.getDealer() != null && car.getDealer().getPhone() != null) {
            return car.getDealer().getPhone();
        }
        if (car.getOwner() != null) {
            return car.getOwner().getPhone();
        }
        return null;
    }

    /** Fire-and-forget view counter, called by the client on mount — decoupled from the
     * cached page fetch above so every real page view counts, not just cache misses. */
    @Transactional
    public void recordView(Long id) {
        Car car = carRepository.findById(id).orElse(null);
        if (car == null || !isPubliclyVisible(car.getStatus())) {
            return;
        }
        carRepository.incrementViewCount(id);
        listingStatsRecorder.view(id);
    }

    @Transactional
    public CarResponse getCarById(Long id) {
        return getCarById(id, null);
    }

    /**
     * Public catalogue lookup. Owners and admins may load non-public statuses (e.g. edit form)
     * without incrementing view count.
     */
    @Transactional
    public CarResponse getCarById(Long id, User viewer) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        boolean privileged = viewer != null
                && (dealerAccessService.canWorkOn(car, viewer.getId()) || viewer.getRole() == com.cars.user.Role.ADMIN);
        if (!isPubliclyVisible(car.getStatus()) && !privileged) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id);
        }
        if (!privileged
                && !orderListingsEnabled
                && Boolean.TRUE.equals(car.getAvailableByOrder())) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id);
        }
        boolean viewCounted = isPubliclyVisible(car.getStatus()) && !privileged;
        if (viewCounted) {
            carRepository.incrementViewCount(id);
            listingStatsRecorder.view(id);
        }
        ensureCanonicalSlug(car);
        // Same bulk-UPDATE staleness as getCarBySlug — see comment there.
        CarResponse response = toDetailResponse(car, privileged);
        if (viewCounted) {
            response.setViewCount(car.getViewCount() + 1);
        }
        return response;
    }

    private CarResponse toDetailResponse(Car car, boolean privileged) {
        CarResponse response = CarResponse.from(car);
        // The detail page's "Rəsmi nümayəndə" seal: this dealer represents THIS listing's make
        // (live official dealer + ACTIVE grant), in stock or by order. Before 2026-11-14 it was
        // the dealer-wide flag, so an official BMW dealer's Toyota read "Rəsmi nümayəndə".
        if (car.getDealer() != null) {
            response.setDealerOfficialRepresentative(isOfficialDealerListing(car.getDealer(), false, car.getMake()));
        }
        if (!privileged) {
            response.maskContactPhones();
        }
        if (car.getOwner() != null) {
            response.withOwnerStats(
                    carRepository.countByOwnerIdAndStatus(car.getOwner().getId(), CarStatus.ACTIVE)
            );
        }
        ListingCatalogDisplay labels = vehicleCatalogService.resolveListingCatalogDisplay(
                car.getMake(),
                car.getModel(),
                car.getGenerationId(),
                car.getModificationId(),
                car.getMarketId(),
                response.getExtras()
        );
        return response.withCatalogDisplay(labels);
    }

    @Transactional
    public CarResponse createCarAsAdmin(com.cars.admin.dto.AdminCreateCarRequest request) {
        Dealer dealer = null;
        User owner = null;

        if (request.getDealerId() != null) {
            dealer = dealerRepository.findById(request.getDealerId())
                    .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", request.getDealerId()));
        }
        if (request.getUserId() != null) {
            owner = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", request.getUserId()));
        }

        // Admin-created listings are published immediately (no moderation queue).
        return saveNewCar(request, dealer, owner, CarStatus.ACTIVE, false);
    }

    @Transactional
    public CarResponse createCar(CreateCarRequest request, Long userId) {
        return createCar(request, userId, null);
    }

    @Transactional
    public CarResponse createCar(CreateCarRequest request, Long userId, String mobileSubmissionKey) {
        if (mobileSubmissionKey != null) {
            var existing = carRepository.findByMobileSubmissionUserIdAndMobileSubmissionKey(
                    userId,
                    mobileSubmissionKey
            );
            if (existing.isPresent()) {
                return CarResponse.from(existing.get());
            }
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", userId));
        listingAbuseGuard.assertCanCreate(user, request);
        Dealer dealer = dealerRepository.findByUserId(userId).orElse(null);
        if (dealer != null) {
            // a team member of a salon the admin has blocked may not list for it
            dealerAccessService.require(userId, com.cars.dealer.DealerPermission.WORK);
        }
        CarResponse created = dealer != null
                ? saveNewCar(request, dealer, null, CarStatus.PENDING_REVIEW, true, userId, mobileSubmissionKey, userId)
                : saveNewCar(request, null, user, CarStatus.PENDING_REVIEW, true, userId, mobileSubmissionKey, userId);
        listingAbuseGuard.recordCreate(userId);
        return created;
    }

    private CarResponse saveNewCar(CreateCarRequest request, Dealer dealer, User owner) {
        return saveNewCar(request, dealer, owner, CarStatus.PENDING_REVIEW, true);
    }

    private CarResponse saveNewCar(
            CreateCarRequest request,
            Dealer dealer,
            User owner,
            CarStatus status,
            boolean notifyReview
    ) {
        return saveNewCar(request, dealer, owner, status, notifyReview, null, null, null);
    }

    private CarResponse saveNewCar(
            CreateCarRequest request,
            Dealer dealer,
            User owner,
            CarStatus status,
            boolean notifyReview,
            Long mobileSubmissionUserId,
            String mobileSubmissionKey,
            Long createdByUserId
    ) {
        boolean byOrder = effectiveAvailableByOrder(request, dealer);
        validateConditionFlags(request);
        // A bulk-import draft has no photos yet — the by-order photo minimum applies when it is
        // published through the edit form (applyCarUpdate), like every other listing.
        validateByOrderListing(request, dealer, byOrder, status != CarStatus.DRAFT);
        // A dealer's displayed name/phone are its verified identity, not free-text fields the
        // form happens to prefill — letting them be edited per-listing would let a listing show
        // a different (or fake) name/number than the actual verified salon behind it.
        String contactName = dealer != null ? dealer.getCompanyName() : trimToNull(request.getContactName());
        if (dealer == null && contactName != null) {
            PersonNameGuard.assertClean(contactName);
        }
        String contactPhone = dealer != null ? resolveDealerContactPhone(dealer) : trimToNull(request.getContactPhone());
        boolean salonBadge = salonShowroomFlag(dealer, byOrder);

        Car car = Car.builder()
                .make(request.getMake())
                .model(request.getModel())
                .year(request.getYear())
                .price(request.getPrice())
                .priceCurrency(request.getPriceCurrency() != null ? request.getPriceCurrency() : PriceCurrency.AZN)
                .mileage(request.getMileage())
                .mileageUnit(request.getMileageUnit() != null ? request.getMileageUnit() : MileageUnit.km)
                .color(request.getColor())
                .fuelType(request.getFuelType())
                .transmission(request.getTransmission())
                .condition(request.getCondition())
                .bodyType(request.getBodyType())
                .engineSize(request.getEngineSize())
                .horsepower(request.getHorsepower())
                .batteryCapacity(request.getBatteryCapacity())
                .doors(request.getDoors())
                .seats(request.getSeats())
                .generationId(request.getGenerationId())
                .modificationId(request.getModificationId())
                .drivetrain(request.getDrivetrain())
                .marketId(request.getMarketId())
                .extras(serializeExtras(request.getExtras()))
                .description(ListingHtmlSanitizer.sanitize(request.getDescription()))
                .vin(normalizeVin(request.getVin()))
                .location(request.getLocation())
                .country(request.getCountry())
                .contactName(contactName)
                .contactPhone(contactPhone)
                .contactEmail(trimToNull(request.getContactEmail()))
                .mobileSubmissionUserId(mobileSubmissionUserId)
                .mobileSubmissionKey(mobileSubmissionKey)
                .createdByUserId(createdByUserId)
                .isOfficial(isOfficialDealerListing(dealer, byOrder, request.getMake()))
                .hasShowroom(salonBadge)
                .vinVerified(false)
                .availableByOrder(byOrder)
                .creditAvailable(Boolean.TRUE.equals(request.getCreditAvailable()))
                .creditRate(request.getCreditRate())
                .barterPossible(Boolean.TRUE.equals(request.getBarterPossible()))
                .hasHit(Boolean.TRUE.equals(request.getHasHit()))
                .painted(Boolean.TRUE.equals(request.getPainted()))
                .forParts(Boolean.TRUE.equals(request.getForParts()))
                .dealer(dealer)
                .owner(owner)
                .status(status)
                .build();
        applyOrderExtraCosts(car, request, byOrder);

        // Save first to get the ID, then generate the slug with it
        // Flush the mobile idempotency constraint before media/storage side effects.
        car = mobileSubmissionKey == null
                ? carRepository.save(car)
                : carRepository.saveAndFlush(car);
        car.setSlug(slugService.generateCarSlug(car.getMake(), car.getModel(), car.getYear(), car.getId()));
        car = carRepository.save(car);
        attachMedia(car, request.getImageUrls(), request.getVideoUrl(), request.getImageDimensions());
        car = carRepository.findById(car.getId()).orElse(car);
        if (byOrder) {
            scheduleCustomsDutyRecalculation(car.getId());
        }
        // Only for a private seller — a dealer's own User.firstName/lastName must never be
        // overwritten with fragments of its company name.
        if (dealer == null) {
            syncSellerContactName(owner, contactName);
        }
        if (notifyReview) {
            // Return immediately as pending; AI moderation runs async.
            // Approve/reject outcomes are delivered via notifications only.
            notificationService.listingSubmittedForSeller(car);
            scheduleAsyncModeration(car.getId());
        }
        if (status == CarStatus.ACTIVE) {
            if (!mediaService.watermarkApprovedListing(car)) {
                throw new IllegalStateException("Listing media watermarking failed");
            }
            frontendRevalidateService.revalidateCarListing(car);
        }
        return CarResponse.from(car);
    }

    /** Persist listing contact display name onto the seller account for next autofill. */
    private void syncSellerContactName(User seller, String contactName) {
        if (seller == null || contactName == null || contactName.isBlank()) {
            return;
        }
        String[] parts = contactName.trim().split("\\s+", 2);
        String first = parts[0];
        String last = parts.length > 1 ? parts[1] : "";
        String currentFirst = seller.getFirstName() == null ? "" : seller.getFirstName();
        String currentLast = seller.getLastName() == null ? "" : seller.getLastName();
        if (first.equals(currentFirst) && last.equals(currentLast)) {
            return;
        }
        seller.setFirstName(first);
        seller.setLastName(last);
        userRepository.save(seller);
    }

    @Transactional
    public CarResponse updateCarAsAdmin(Long id, CreateCarRequest request) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        return applyCarUpdate(car, request);
    }

    @Transactional
    public CarResponse updateCar(Long id, CreateCarRequest request, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));

        if (!dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }

        return applyCarUpdate(car, request);
    }

    private CarResponse applyCarUpdate(Car car, CreateCarRequest request) {
        // A bulk-import draft saved through the full edit form (photos and all — the request's own
        // validation) is published here: it now counts against the seller's listing quota.
        boolean publishingDraft = car.getStatus() == CarStatus.DRAFT;
        if (publishingDraft) {
            listingAbuseGuard.assertCanPublishDraft(car.getSellerUser());
        }
        Dealer dealer = car.getDealer();
        boolean byOrder = effectiveAvailableByOrder(request, dealer);
        validateConditionFlags(request);
        validateByOrderListing(request, dealer, byOrder);

        car.setMake(request.getMake());
        car.setModel(request.getModel());
        car.setYear(request.getYear());
        car.setPrice(request.getPrice());
        car.setPriceCurrency(request.getPriceCurrency() != null ? request.getPriceCurrency() : PriceCurrency.AZN);
        car.setMileage(request.getMileage());
        car.setMileageUnit(request.getMileageUnit() != null ? request.getMileageUnit() : MileageUnit.km);
        car.setColor(request.getColor());
        car.setFuelType(request.getFuelType());
        car.setTransmission(request.getTransmission());
        car.setCondition(request.getCondition());
        car.setBodyType(request.getBodyType());
        car.setEngineSize(request.getEngineSize());
        car.setHorsepower(request.getHorsepower());
        car.setBatteryCapacity(request.getBatteryCapacity());
        car.setDoors(request.getDoors());
        car.setSeats(request.getSeats());
        car.setGenerationId(request.getGenerationId());
        car.setModificationId(request.getModificationId());
        car.setDrivetrain(request.getDrivetrain());
        car.setMarketId(request.getMarketId());
        car.setExtras(serializeExtras(request.getExtras()));
        car.setDescription(ListingHtmlSanitizer.sanitize(request.getDescription()));
        car.setVin(normalizeVin(request.getVin()));
        car.setLocation(request.getLocation());
        car.setCountry(request.getCountry());
        String nextContactName = dealer != null ? dealer.getCompanyName() : trimToNull(request.getContactName());
        if (dealer == null && nextContactName != null) {
            PersonNameGuard.assertClean(nextContactName);
        }
        car.setContactName(nextContactName);
        if (dealer == null) {
            syncSellerContactName(car.getSellerUser(), nextContactName);
        }
        car.setContactPhone(dealer != null ? resolveDealerContactPhone(dealer) : trimToNull(request.getContactPhone()));
        car.setContactEmail(trimToNull(request.getContactEmail()));
        car.setIsOfficial(isOfficialDealerListing(dealer, byOrder, request.getMake()));
        car.setHasShowroom(salonShowroomFlag(dealer, byOrder));
        // Ignore client vinVerified — sellers cannot self-assert; keep existing admin/system flag.
        car.setAvailableByOrder(byOrder);
        applyOrderExtraCosts(car, request, byOrder);
        // Price/engine/fuel/year may have changed — drop the old snapshot so a stale figure is
        // never shown; by-order listings get a fresh one after commit.
        car.setCustomsDutyEstimate(null);
        car.setCustomsDutyBreakdown(null);
        car.setCustomsDutyUsdCourse(null);
        car.setCustomsDutyCalculatedAt(null);
        car.setCreditAvailable(Boolean.TRUE.equals(request.getCreditAvailable()));
        // Public clients omit creditRate; only overwrite when a value is sent (admin).
        if (request.getCreditRate() != null) {
            car.setCreditRate(request.getCreditRate());
        } else if (!Boolean.TRUE.equals(request.getCreditAvailable())) {
            car.setCreditRate(null);
        }
        car.setBarterPossible(Boolean.TRUE.equals(request.getBarterPossible()));
        car.setHasHit(Boolean.TRUE.equals(request.getHasHit()));
        car.setPainted(Boolean.TRUE.equals(request.getPainted()));
        car.setForParts(Boolean.TRUE.equals(request.getForParts()));
        car.setSlug(slugService.generateCarSlug(car.getMake(), car.getModel(), car.getYear(), car.getId()));
        // Reset to pending review when listing content changes
        car.setStatus(CarStatus.PENDING_REVIEW);

        car = carRepository.save(car);
        if (publishingDraft && car.getSellerUser() != null) {
            listingAbuseGuard.recordCreate(car.getSellerUser().getId());
        }
        replaceMedia(car, request.getImageUrls(), request.getVideoUrl(), request.getImageDimensions());
        car = carRepository.findById(car.getId()).orElse(car);
        if (byOrder) {
            scheduleCustomsDutyRecalculation(car.getId());
        }
        notificationService.listingSubmittedForSeller(car);
        scheduleAsyncModeration(car.getId());
        // Was possibly ACTIVE — clear public caches while pending review
        frontendRevalidateService.revalidateCarListing(car);
        return CarResponse.from(car);
    }

    private static void validateConditionFlags(CreateCarRequest request) {
        if (request.getCondition() == CarCondition.NEW
                && (Boolean.TRUE.equals(request.getHasHit())
                || Boolean.TRUE.equals(request.getPainted())
                || Boolean.TRUE.equals(request.getForParts()))) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_NEW_CONDITION_CONFLICT);
        }
    }

    /**
     * Salon chip stamp: live commercial dealer + in-stock listing.
     * Physical building ({@code operatesSalon}) is optional profile info, not this gate.
     * Official in-stock listings may also get this flag; the card still shows Rəsmi only.
     */
    private static boolean salonShowroomFlag(Dealer dealer, boolean byOrder) {
        return !byOrder && dealer != null && dealer.isSalonActive();
    }

    /**
     * Rəsmi: a live official dealer's in-stock listing of a make it holds an ACTIVE official grant
     * for (the makes named in the business application, or added by an admin). Before
     * 2026-11-14 the grant was never read — every in-stock make of an official dealer got Rəsmi.
     */
    private boolean isOfficialDealerListing(Dealer dealer, boolean byOrder, String make) {
        return !byOrder && dealer != null && dealer.isOfficialRepresentative() && dealer.isSalonActive()
                && make != null
                && dealerBrandAuthorizationRepository.existsByDealerIdAndMakeIgnoreCaseAndAuthorizationTypeAndStatus(
                        dealer.getId(), make.trim(),
                        com.cars.dealer.DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE,
                        com.cars.dealer.DealerBrandAuthorizationStatus.ACTIVE);
    }

    /** Sifarişlə is a per-listing tick for every live dealer — never inferred from type. */
    private static boolean effectiveAvailableByOrder(CreateCarRequest request, Dealer dealer) {
        return Boolean.TRUE.equals(request.getAvailableByOrder());
    }

    private void validateByOrderListing(CreateCarRequest request, Dealer dealer, boolean byOrder) {
        validateByOrderListing(request, dealer, byOrder, true);
    }

    /** Bulk-import preview: may this dealer mark a row "sifarişlə"? Same rules as the form, minus photos. */
    public void assertMayListByOrder(Dealer dealer) {
        validateByOrderListing(null, dealer, true, false);
    }

    private void validateByOrderListing(CreateCarRequest request, Dealer dealer, boolean byOrder, boolean requirePhotos) {
        if (!byOrder) {
            return;
        }
        if (!orderListingsEnabled) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_ORDER_DISABLED);
        }
        // Sifarişlə is a per-listing choice for any live dealer. Private sellers cannot
        // mark a car as by-order; inactive salons are not live dealers yet.
        if (dealer == null || !isEligibleOrderBusiness(dealer)) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED);
        }
        if (requirePhotos && (request.getImageUrls() == null || request.getImageUrls().size() < ListingMediaLimits.MIN_IMAGES_BY_ORDER)) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_ORDER_MIN_PHOTOS);
        }
        // The costs block is optional ("add customs and shipping to the price?"), so nothing
        // customs-related is required here.
    }

    /**
     * By-order, as on the source (2026-11-04, simplified): the price is always the delivered-to-Baku
     * price ("Bakı təhvili") — shipping in it, customs not. There is no dealer choice: the system
     * computes customs for customsOrigin (default OTHER) and buyers see ≈ price + customs as the
     * headline. In-stock: nothing.
     */
    static void applyOrderExtraCosts(Car car, CreateCarRequest request, boolean byOrder) {
        if (!byOrder) {
            car.setCustomsIncluded(null);
            car.setCustomsOrigin(null);
            car.setTransportIncluded(null);
            car.setBakuDeliveryPrice(null);
            car.setBakuDeliveryPriceCurrency(null);
            return;
        }
        // 2026-11-04: no dealer choice any more — the price is the delivered-to-Baku price, the
        // system computes customs (CustomsDutyRecalculator) and buyers see ≈ price + customs.
        car.setCustomsIncluded(false);
        car.setTransportIncluded(true);
        car.setCustomsOrigin(com.cars.customs.CustomsOrigin.orDefault(request.getCustomsOrigin()));
        car.setBakuDeliveryPrice(null);
        car.setBakuDeliveryPriceCurrency(null);
    }

    /** dealers.phone (business contact) when set, else the dealer's own login phone. */
    private static String resolveDealerContactPhone(Dealer dealer) {
        String phone = trimToNull(dealer.getPhone());
        if (phone != null) {
            return phone;
        }
        return dealer.getUser() != null ? trimToNull(dealer.getUser().getPhone()) : null;
    }

    private static boolean isEligibleOrderBusiness(Dealer dealer) {
        return dealer.isSalonActive();
    }

    /** Ensure the listing row + media are committed before background AI runs. */
    /** Runs after commit so the background thread sees the saved row (same shape as moderation). */
    private void scheduleCustomsDutyRecalculation(Long carId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    customsDutyRecalculator.recalculateAsync(carId);
                }
            });
        } else {
            customsDutyRecalculator.recalculateAsync(carId);
        }
    }

    private void scheduleAsyncModeration(Long carId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    listingModerationService.moderateAfterSubmitAsync(carId);
                }
            });
        } else {
            listingModerationService.moderateAfterSubmitAsync(carId);
        }
    }

    /** Deletes every stored (S3/local) media object for a listing — best-effort, called by
     * every path that permanently removes a car row, so none of them orphan storage. */
    private void purgeStoredMedia(Long carId) {
        Long ownerId = carRepository.findById(carId)
                .map(Car::getSellerUser).map(com.cars.user.User::getId).orElse(null);
        for (CarMedia media : carMediaRepository.findByCarIdOrderByDisplayOrderAsc(carId)) {
            // only this listing's own files — a URL of someone else's must never take their file
            // with it (MEDIA-SEC-004)
            if (media.getS3Key() != null && !media.getS3Key().isBlank()
                    && mediaService.belongsToListing(media.getS3Key(), ownerId, carId)) {
                mediaService.deleteStoredObject(media.getS3Key());
            }
        }
    }

    @Transactional
    public void deleteCarAsAdmin(Long id) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        purgeStoredMedia(id);
        carRepository.delete(car);
    }

    @Transactional
    public void deleteCar(Long id, Long userId, boolean isAdmin) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));

        if (!isAdmin && !dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }
        // A salon's STAFF may edit, not delete (dealer team permissions, 2026-11-05).
        if (!isAdmin && !dealerAccessService.canDo(car, userId, com.cars.dealer.DealerPermission.MANAGE)) {
            throw ApiErrors.forbidden(ErrorCode.DEALER_PERMISSION_DENIED);
        }

        // Same as every other status change: the listing must leave the cached public pages
        // (detail, make/model/city hubs) now, not when their ISR window runs out.
        frontendRevalidateService.revalidateCarListing(car);
        purgeStoredMedia(id);
        carRepository.delete(car);
    }

    /** Account deletion / admin purge — removes stored media files then the listing row. */
    @Transactional
    public void purgeListing(Long carId) {
        Car car = carRepository.findById(carId).orElse(null);
        if (car == null) {
            return;
        }
        frontendRevalidateService.revalidateCarListing(car);
        purgeStoredMedia(carId);
        carRepository.delete(car);
    }

    /** Raw status set, no transition validation or side effects (notifications, slug regen, AI
     * event log) — not exposed over HTTP; use {@code AdminService#approveCar/rejectCar/archiveCar}
     * for admin-driven transitions. Kept for test setup, where forcing a status directly is fine. */
    @Transactional
    public CarResponse updateStatus(Long id, CarStatus status) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        car.setStatus(status);
        Car saved = carRepository.save(car);
        frontendRevalidateService.revalidateCarListing(saved);
        return CarResponse.from(saved);
    }

    @Transactional
    public CarResponse markAsSold(Long id, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));

        if (!dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }
        // SOLD is publicly visible: from a pending, rejected or draft listing it would skip
        // moderation. Only a live or an expired listing can be sold — the same rule as the
        // "…" menu and the bulk action.
        requireLiveOrExpired(car);

        car.setStatus(CarStatus.SOLD);
        Car saved = carRepository.save(car);
        frontendRevalidateService.revalidateCarListing(saved);
        return CarResponse.from(saved);
    }

    private static final java.time.Duration BUMP_COOLDOWN = java.time.Duration.ofHours(24);

    /** Owner-only "push to top" — free, rate-limited to once per rolling 24h window since
     * whichever is later: the listing's creation, or its last bump. Also the only way to
     * reactivate an EXPIRED listing (see {@link #expireStaleListings}) — same action, same
     * cooldown rule, no separate "reactivate" endpoint needed since an expired listing's
     * anchor date is always well past the 24h cooldown by definition. */
    @Transactional
    public CarResponse bumpListing(Long id, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));

        if (!dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }
        // Live or expired listings are worth pushing to the top — not sold/pending/rejected.
        requireLiveOrExpired(car);

        java.time.LocalDateTime anchor = car.getBumpedAt() != null ? car.getBumpedAt() : car.getCreatedAt();
        java.time.LocalDateTime nextEligibleAt = anchor.plus(BUMP_COOLDOWN);
        if (java.time.LocalDateTime.now().isBefore(nextEligibleAt)) {
            throw ApiErrors.of(
                    ErrorCode.LISTING_BUMP_NOT_ELIGIBLE,
                    org.springframework.http.HttpStatus.TOO_MANY_REQUESTS,
                    java.util.Map.of("nextEligibleAt", nextEligibleAt.toString()));
        }

        car.setBumpedAt(java.time.LocalDateTime.now());
        car.setStatus(CarStatus.ACTIVE);
        Car saved = carRepository.save(car);
        frontendRevalidateService.revalidateCarListing(saved);
        return CarResponse.from(saved);
    }

    /** Sold/bump apply to a live or an expired listing only; anything else is a status error,
     * not an ownership one. */
    private static void requireLiveOrExpired(Car car) {
        if (car.getStatus() != CarStatus.ACTIVE && car.getStatus() != CarStatus.EXPIRED) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_NOT_APPLICABLE);
        }
    }

    /**
     * Bulk import: one validated row → an owner-only DRAFT of the dealer (no photos yet, no
     * moderation, no notification). Publishing happens later through the edit form.
     */
    @Transactional
    public CarResponse createImportDraft(CreateCarRequest request, Dealer dealer, Long createdByUserId) {
        return saveNewCar(request, dealer, null, CarStatus.DRAFT, false, null, null, createdByUserId);
    }

    /**
     * Owner's price-only change (bulk "change price"). A draft just takes the price; any other
     * listing goes back to review exactly like a full edit does ({@link #applyCarUpdate}): status
     * PENDING_REVIEW, stale customs estimate dropped, moderation + seller notice, caches cleared.
     */
    @Transactional
    public CarResponse changePrice(Long id, java.math.BigDecimal newPrice, Long userId) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        if (!dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }
        if (newPrice == null || newPrice.signum() <= 0) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_PRICE_INVALID);
        }
        car.setPrice(newPrice);
        if (car.getStatus() == CarStatus.DRAFT) {
            return CarResponse.from(carRepository.save(car));
        }
        boolean byOrder = Boolean.TRUE.equals(car.getAvailableByOrder());
        car.setCustomsDutyEstimate(null);
        car.setCustomsDutyBreakdown(null);
        car.setCustomsDutyUsdCourse(null);
        car.setCustomsDutyCalculatedAt(null);
        car.setStatus(CarStatus.PENDING_REVIEW);
        car = carRepository.save(car);
        if (byOrder) {
            scheduleCustomsDutyRecalculation(car.getId());
        }
        notificationService.listingSubmittedForSeller(car);
        scheduleAsyncModeration(car.getId());
        frontendRevalidateService.revalidateCarListing(car);
        return CarResponse.from(car);
    }

    static final java.time.Duration DRAFT_LIFETIME = java.time.Duration.ofDays(60);
    static final java.time.Duration DRAFT_WARNING_BEFORE = java.time.Duration.ofDays(7);

    /**
     * Daily: drafts untouched for 60 days are deleted; their owners are told once, 7 days ahead
     * (drafts whose last change falls on the day 53 days ago).
     */
    @org.springframework.scheduling.annotation.Scheduled(cron = "${app.listing.draft-cleanup-cron:0 30 3 * * *}")
    public void purgeStaleDrafts() {
        purgeStaleDrafts(java.time.LocalDateTime.now());
    }

    void purgeStaleDrafts(java.time.LocalDateTime now) {
        java.time.LocalDateTime warnTo = now.minus(DRAFT_LIFETIME).plus(DRAFT_WARNING_BEFORE);
        java.time.LocalDateTime warnFrom = warnTo.minusDays(1);
        java.util.Map<Long, Long> expiringPerUser = new java.util.HashMap<>();
        // Runs from the scheduler, outside any transaction: the seller is resolved in the query
        // (reading draft.getDealer().getUser() here threw LazyInitializationException).
        for (Long sellerId : carRepository.findSellerUserIdsByStatusAndUpdatedAtBetween(CarStatus.DRAFT, warnFrom, warnTo)) {
            if (sellerId != null) {
                expiringPerUser.merge(sellerId, 1L, Long::sum);
            }
        }
        expiringPerUser.forEach((userId, count) -> {
            try {
                notificationService.draftsExpiringSoon(userId, count);
            } catch (RuntimeException e) {
                log.warn("Draft expiry notice failed for user {}", userId, e);
            }
        });
        java.time.LocalDateTime cutoff = now.minus(DRAFT_LIFETIME);
        int purged = 0;
        // One transaction per draft: purgeListing reads the seller (dealer → user) lazily, and a
        // failure must not roll back the drafts already deleted.
        var perDraft = new org.springframework.transaction.support.TransactionTemplate(transactionManager);
        for (Long id : carRepository.findIdsByStatusAndUpdatedAtBefore(CarStatus.DRAFT, cutoff)) {
            try {
                perDraft.executeWithoutResult(status -> purgeListing(id));
                purged++;
            } catch (RuntimeException e) {
                log.warn("Stale draft {} could not be deleted", id, e);
            }
        }
        if (purged > 0) {
            log.info("Deleted {} draft(s) untouched since before {}", purged, cutoff);
        }
    }

    private static final java.time.Duration LISTING_LIFETIME = java.time.Duration.ofDays(30);

    /** Runs hourly: any ACTIVE listing whose owner hasn't bumped it (or created it, if never
     * bumped) within the last 30 days auto-expires. The owner can bring it straight back with
     * a bump ({@link #bumpListing}) — expiry never deletes anything. */
    @org.springframework.scheduling.annotation.Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void expireStaleListings() {
        java.time.LocalDateTime cutoff = java.time.LocalDateTime.now().minus(LISTING_LIFETIME);
        java.util.List<String> slugs = carRepository.findSlugsToExpire(cutoff);
        int expired = carRepository.expireStaleActiveListings(cutoff);
        if (expired > 0) {
            log.info("Auto-expired {} listing(s) inactive since before {}", expired, cutoff);
        }
        // Before 2026-11-17 the bulk update told nobody: an expired page stayed cached as live (up
        // to the 60 s fallback) and IndexNow never heard of it, unlike sold or deleted listings.
        // After commit, or the frontend could refetch the still-ACTIVE row.
        if (slugs.isEmpty()) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    revalidateExpired(slugs);
                }
            });
        } else {
            revalidateExpired(slugs);
        }
    }

    private void revalidateExpired(java.util.List<String> slugs) {
        for (int i = 0; i < slugs.size(); i += EXPIRY_REVALIDATE_BATCH) {
            java.util.List<String> batch = slugs.subList(i, Math.min(i + EXPIRY_REVALIDATE_BATCH, slugs.size()));
            java.util.List<String> paths = new java.util.ArrayList<>();
            java.util.List<String> tags = new java.util.ArrayList<>(java.util.List.of("cars", "seo:sitemap", "seo:hubs"));
            for (String slug : batch) {
                paths.add("/elanlar/" + slug);
                tags.add("car:" + slug);
            }
            frontendRevalidateService.revalidate(paths, tags);
        }
    }

    private static final int EXPIRY_REVALIDATE_BATCH = 50;

    /** Public dealer profile — never expose non-public statuses regardless of the requested filter.
     * Phones masked; anonymous visitors browsing a dealer's storefront get the same reveal-on-demand
     * treatment as any other public listing view. */
    @Transactional(readOnly = true)
    public Page<CarResponse> getDealerCars(Long dealerId, CarStatus status, Pageable pageable) {
        return getDealerCars(dealerId, status, null, pageable);
    }

    /** Public storefront, optionally one make only (case-insensitive) — the salon×make SEO page. */
    public Page<CarResponse> getDealerCars(Long dealerId, CarStatus status, String make, Pageable pageable) {
        CarStatus effective = status != null && isPubliclyVisible(status) ? status : CarStatus.ACTIVE;
        Specification<Car> spec = CarSpecification.dealerPublicStorefront(
                dealerId, effective, orderListingsEnabled, make);
        return carRepository.findAll(spec, pageable)
                .map(car -> CarResponse.from(car).maskContactPhones());
    }

    /** Makes in a dealer's public storefront (live listings only), most stocked first. */
    @Transactional(readOnly = true)
    public java.util.List<DealerMakeCount> getDealerMakes(Long dealerId) {
        return carRepository.countActiveMakesForDealer(dealerId, orderListingsEnabled).stream()
                .filter(row -> row[0] != null)
                .map(row -> new DealerMakeCount(row[0].toString(), ((Number) row[1]).longValue()))
                .toList();
    }

    public record DealerMakeCount(String make, long count) {}

    /** Dealer's own "my listings" dashboard — real phone, they own this data. Same
     * any-status-included shape as getOwnerCars (their dashboard needs to show
     * PENDING_REVIEW/REJECTED too, not just what's publicly visible). */
    @Transactional(readOnly = true)
    public Page<CarResponse> getMyDealerCars(Long dealerId, CarStatus status, Pageable pageable) {
        if (status != null) {
            return carRepository.findByDealerIdAndStatus(dealerId, status, pageable).map(CarResponse::from);
        }
        return carRepository.findByDealerId(dealerId, pageable).map(CarResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<CarResponse> getOwnerCars(Long ownerId, CarStatus status, Pageable pageable) {
        if (status != null) {
            return carRepository.findByOwnerIdAndStatus(ownerId, status, pageable).map(CarResponse::from);
        }
        return carRepository.findByOwnerId(ownerId, pageable).map(CarResponse::from);
    }

    private void attachMedia(
            Car car,
            java.util.List<String> imageUrls,
            String videoUrl,
            java.util.List<CreateCarRequest.ImageDimension> imageDimensions
    ) {
        attachMedia(car, imageUrls, videoUrl, imageDimensions, java.util.Map.of());
    }

    /**
     * @param imageDimensions dimensions the frontend already read from each image's
     *                        /media/confirm response, keyed by URL — the fast path. Falls back
     *                        to MediaService.probeDimensions (a one-time read, no watermark)
     *                        for any URL not covered, e.g. admin/script-created listings.
     * @param previousMediaByUrl media already attached to this car before this call (edit-save
     *                           resubmitting unchanged photos), keyed by URL — skip re-watermarking
     *                           those and carry over their already-known dimensions instead of
     *                           re-probing them.
     */
    // Package-private (not private) so the watermark-idempotency exclusion logic can be unit
    // tested directly with mocked collaborators, without exercising the full listing pipeline.
    void attachMedia(
            Car car,
            java.util.List<String> imageUrls,
            String videoUrl,
            java.util.List<CreateCarRequest.ImageDimension> imageDimensions,
            java.util.Map<String, CarMedia> previousMediaByUrl
    ) {
        java.util.Map<String, CreateCarRequest.ImageDimension> dimensionsByUrl = imageDimensions == null
                ? java.util.Map.of()
                : imageDimensions.stream().collect(java.util.stream.Collectors.toMap(
                        CreateCarRequest.ImageDimension::url, d -> d, (a, b) -> a));
        // Keep the in-memory collection in sync: findById within the same transaction returns
        // the cached entity, so moderation would otherwise see an empty media list.
        if (imageUrls != null && !imageUrls.isEmpty()) {
            imageUrls = imageUrls.stream().distinct().toList();
            for (int i = 0; i < imageUrls.size(); i++) {
                String url = imageUrls.get(i);
                CarMedia previous = previousMediaByUrl.get(url);
                // already this listing's photo (an edit re-sending it), or a confirmed upload of
                // the listing's owner — never someone else's or an unvalidated one (MEDIA-SEC-004/005).
                // Not re-downloaded: re-analysing here caused a publish timeout before.
                if (previous == null) {
                    mediaService.claimForListing(url, ownerIdOf(car), actingUserId(), car.getId());
                }
                Integer width;
                Integer height;
                if (previous != null) {
                    width = previous.getWidth();
                    height = previous.getHeight();
                } else {
                    CreateCarRequest.ImageDimension provided = dimensionsByUrl.get(url);
                    if (provided != null && provided.width() != null && provided.height() != null) {
                        width = provided.width();
                        height = provided.height();
                    } else {
                        var dim = mediaService.probeDimensions(url);
                        width = dim != null ? dim.width() : null;
                        height = dim != null ? dim.height() : null;
                    }
                }
                CarMedia media = CarMedia.builder()
                        .url(url)
                        .s3Key(mediaService.extractS3Key(url))
                        .mediaType(MediaType.IMAGE)
                        .isPrimary(i == 0)
                        .displayOrder(i)
                        .width(width)
                        .height(height)
                        .systemWatermarked(previous != null && previous.isSystemWatermarked())
                        .car(car)
                        .build();
                car.getMedia().add(carMediaRepository.save(media));
            }
        }
        if (videoUrl != null && !videoUrl.isBlank()) {
            if (!previousMediaByUrl.containsKey(videoUrl)) {
                mediaService.claimForListing(videoUrl, ownerIdOf(car), actingUserId(), car.getId());
            }
            CarMedia video = CarMedia.builder()
                    .url(videoUrl)
                    .s3Key(mediaService.extractS3Key(videoUrl))
                    .mediaType(MediaType.VIDEO)
                    .isPrimary(false)
                    .displayOrder(imageUrls != null ? imageUrls.size() : 0)
                    .car(car)
                    .build();
            car.getMedia().add(carMediaRepository.save(video));
        }
    }

    /** The account that publishes the listing (a dealer's user, or the private seller); null for
     * an admin-created listing with neither. */
    private static Long ownerIdOf(Car car) {
        com.cars.user.User seller = car.getSellerUser();
        return seller != null ? seller.getId() : null;
    }

    /** The signed-in user saving the listing (owner, or an admin acting for someone); null off-request. */
    private static Long actingUserId() {
        var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getPrincipal() instanceof User user ? user.getId() : null;
    }

    private void replaceMedia(
            Car car,
            java.util.List<String> imageUrls,
            String videoUrl,
            java.util.List<CreateCarRequest.ImageDimension> imageDimensions
    ) {
        if (imageUrls == null && (videoUrl == null || videoUrl.isBlank())) {
            return;
        }
        // images AND the video: re-sending this listing's own video on an edit is not a new claim
        java.util.Map<String, CarMedia> previousMediaByUrl = car.getMedia().stream()
                .collect(java.util.stream.Collectors.toMap(
                        CarMedia::getUrl, java.util.function.Function.identity(), (a, b) -> a));
        carMediaRepository.deleteByCarId(car.getId());
        car.getMedia().clear();
        attachMedia(car, imageUrls, videoUrl, imageDimensions, previousMediaByUrl);
    }

    /** Public catalogue detail — only live (or sold) listings. */
    private void requirePubliclyVisible(Car car) {
        if (!isPubliclyVisible(car.getStatus())) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", car.getId());
        }
        if (!orderListingsEnabled && Boolean.TRUE.equals(car.getAvailableByOrder())) {
            throw ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", car.getId());
        }
    }

    /** Rewrite legacy {@code make-model-year-id} slugs to {@code id-make-model-year}. */
    private void ensureCanonicalSlug(Car car) {
        if (car.getId() == null) {
            return;
        }
        String canonical = slugService.generateCarSlug(car.getMake(), car.getModel(), car.getYear(), car.getId());
        if (!canonical.equals(car.getSlug())) {
            car.setSlug(canonical);
            carRepository.save(car);
        }
    }

    /**
     * Startup/idempotent: migrate all listing slugs to id-prefix format.
     * @return number of rows updated
     */
    @Transactional
    public int ensureIdPrefixedSlugs() {
        int updated = 0;
        var pageable = org.springframework.data.domain.PageRequest.of(0, 200);
        org.springframework.data.domain.Page<Car> page;
        do {
            page = carRepository.findAll(pageable);
            java.util.List<Car> changed = new java.util.ArrayList<>();
            for (Car car : page.getContent()) {
                if (car.getId() == null) {
                    continue;
                }
                String canonical = slugService.generateCarSlug(
                        car.getMake(), car.getModel(), car.getYear(), car.getId());
                if (!canonical.equals(car.getSlug())) {
                    car.setSlug(canonical);
                    changed.add(car);
                    updated++;
                }
            }
            if (!changed.isEmpty()) {
                carRepository.saveAll(changed);
            }
            if (page.hasNext()) {
                pageable = pageable.next();
            }
        } while (page.hasNext());
        return updated;
    }

    private static boolean isPubliclyVisible(CarStatus status) {
        return status == CarStatus.ACTIVE || status == CarStatus.SOLD;
    }

    private static String serializeExtras(java.util.List<String> extras) {
        if (extras == null || extras.isEmpty()) {
            return null;
        }
        return String.join(",", extras);
    }

    /** Trim spaces/dashes and uppercase; blank becomes null. */
    private static String normalizeVin(String raw) {
        if (raw == null) {
            return null;
        }
        String vin = raw.replaceAll("[\\s-]+", "").toUpperCase();
        return vin.isEmpty() ? null : vin;
    }

    private static String trimToNull(String raw) {
        if (raw == null) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
