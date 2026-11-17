package com.cars.car;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.SalonStatus;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integration coverage for the listing lifecycle against a live database: create → (approve) →
 * edit → sold/delete, plus the ownership and business-rule gates around each transition.
 * ListingModerationService is mocked out — its async rule-check auto-rejects photo-less
 * listings behind the tests' back (nondeterministic status flips); the moderation pipeline
 * has its own dedicated coverage. Everything else (abuse guard, notifications, slug
 * generation) runs for real. Not @Transactional — the create path registers afterCommit
 * hooks, so tests commit for real and clean up precisely.
 */
@SpringBootTest(properties = "app.product.order-listings-enabled=false")
class CarServiceIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.content.FrontendRevalidateService frontendRevalidateService;

    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdCarIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        // Owner-scoped (not id-tracked) so listings created inside assertThrows lambdas —
        // whose responses are discarded — are removed too.
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdCarIds.clear();
        createdUserIds.clear();
    }

    private User newBuyer() {
        User user = userRepository.save(User.builder()
                .email("cartest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Car")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    /** Unique year+mileage per call so ListingAbuseGuard's near-duplicate check never trips. */
    private CreateCarRequest validRequest() {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Car Tester");
        request.setContactPhone("+994511234567");
        return request;
    }

    private CarResponse create(User seller, CreateCarRequest request) {
        CarResponse created = carService.createCar(request, seller.getId());
        createdCarIds.add(created.getId());
        return created;
    }

    // ─── Create ─────────────────────────────────────────────────────────────

    @Test
    void createCar_startsPendingReview_withIdPrefixedSlug() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());

        assertEquals(CarStatus.PENDING_REVIEW, created.getStatus());
        assertNotNull(created.getSlug());
        assertTrue(created.getSlug().contains(String.valueOf(created.getId())),
                "slug must embed the listing id: " + created.getSlug());
    }

    @Test
    void createCar_newConditionWithDamageFlags_rejected() {
        User seller = newBuyer();
        CreateCarRequest request = validRequest();
        request.setCondition(CarCondition.NEW);
        request.setHasHit(true);

        ApiException ex = assertThrows(ApiException.class, () -> create(seller, request));
        assertEquals(ErrorCode.LISTING_NEW_CONDITION_CONFLICT, ex.getErrorCode());
    }

    @Test
    void createCar_byOrder_rejectedWhileFeatureFlagOff() {
        User seller = newBuyer();
        CreateCarRequest request = validRequest();
        request.setAvailableByOrder(true);

        ApiException ex = assertThrows(ApiException.class, () -> create(seller, request));
        assertEquals(ErrorCode.LISTING_ORDER_DISABLED, ex.getErrorCode());
    }

    @Test
    void createCar_sameCarTwice_duplicateGuardTrips() {
        User seller = newBuyer();
        CreateCarRequest request = validRequest();
        create(seller, request);

        ApiException ex = assertThrows(ApiException.class, () -> create(seller, request));
        assertEquals(ErrorCode.LISTING_DUPLICATE, ex.getErrorCode());
    }

    @Test
    void createCar_sameMobileSubmissionKey_returnsOriginalListing() {
        User seller = newBuyer();
        CreateCarRequest request = validRequest();
        String submissionKey = "mobile-submit-key-" + System.nanoTime();

        CarResponse first = carService.createCar(request, seller.getId(), submissionKey);
        createdCarIds.add(first.getId());
        CarResponse retried = carService.createCar(request, seller.getId(), submissionKey);

        assertEquals(first.getId(), retried.getId());
        assertEquals(1, carRepository.countByOwnerId(seller.getId()));
    }

    // ─── Visibility ─────────────────────────────────────────────────────────

    @Test
    void getCarById_pendingListing_hiddenFromPublic_visibleToOwner() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());

        ApiException ex = assertThrows(ApiException.class, () -> carService.getCarById(created.getId()));
        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());

        CarResponse ownerView = carService.getCarById(created.getId(), seller);
        assertEquals(created.getId(), ownerView.getId());
        assertNotNull(ownerView.getMakeId());
        assertNotNull(ownerView.getModelId());
    }

    // ─── Update ─────────────────────────────────────────────────────────────

    @Test
    void updateCar_byNonOwner_forbidden() {
        User seller = newBuyer();
        User stranger = newBuyer();
        CarResponse created = create(seller, validRequest());

        ApiException ex = assertThrows(
                ApiException.class,
                () -> carService.updateCar(created.getId(), validRequest(), stranger.getId()));
        assertEquals(ErrorCode.LISTING_NOT_OWNED, ex.getErrorCode());
    }

    @Test
    void updateCar_afterApproval_resetsToPendingReview() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);

        CreateCarRequest edit = validRequest();
        edit.setPrice(BigDecimal.valueOf(99999));
        CarResponse updated = carService.updateCar(created.getId(), edit, seller.getId());

        assertEquals(CarStatus.PENDING_REVIEW, updated.getStatus());
        assertEquals(0, BigDecimal.valueOf(99999).compareTo(updated.getPrice()));
    }

    @Test
    void createCar_batteryCapacity_roundTripsAndStaysOptional() {
        User seller = newBuyer();

        CreateCarRequest electric = validRequest();
        electric.setFuelType(FuelType.ELECTRIC);
        electric.setBatteryCapacity(BigDecimal.valueOf(75.5));
        CarResponse created = create(seller, electric);
        assertEquals(0, BigDecimal.valueOf(75.5).compareTo(created.getBatteryCapacity()));

        CreateCarRequest petrol = validRequest();
        CarResponse createdWithoutBattery = create(seller, petrol);
        assertNull(createdWithoutBattery.getBatteryCapacity());
    }

    @Test
    void updateCar_batteryCapacity_changesPersist() {
        User seller = newBuyer();
        CreateCarRequest initial = validRequest();
        initial.setFuelType(FuelType.PLUG_IN_HYBRID);
        initial.setBatteryCapacity(BigDecimal.valueOf(12.0));
        CarResponse created = create(seller, initial);

        CreateCarRequest edit = validRequest();
        edit.setFuelType(FuelType.PLUG_IN_HYBRID);
        edit.setBatteryCapacity(BigDecimal.valueOf(18.3));
        CarResponse updated = carService.updateCar(created.getId(), edit, seller.getId());

        assertEquals(0, BigDecimal.valueOf(18.3).compareTo(updated.getBatteryCapacity()));
    }

    @Test
    void getCarBySlug_isReadOnly_doesNotIncrementViewCount() {
        // View counting moved to the separate recordView() call (fired client-side, not tied
        // to this — cached — read path) so a cached repeat fetch doesn't silently stop counting.
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);

        carService.getCarBySlug(created.getSlug());
        carService.getCarBySlug(created.getSlug());

        assertEquals(0, carRepository.findById(created.getId()).orElseThrow().getViewCount());
    }

    @Test
    void recordView_incrementsPersistedViewCount() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);

        carService.recordView(created.getId());
        carService.recordView(created.getId());

        assertEquals(2, carRepository.findById(created.getId()).orElseThrow().getViewCount());
    }

    @Test
    void recordView_pendingListing_notCounted() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());

        carService.recordView(created.getId());

        assertEquals(0, carRepository.findById(created.getId()).orElseThrow().getViewCount());
    }

    // ─── Bump ───────────────────────────────────────────────────────────────

    /** Car#createdAt is @Column(updatable = false) — JPA silently ignores a setter-based
     * change, so backdating for tests has to go around Hibernate via raw SQL. */
    private void backdateCreatedAt(Long carId, long hoursAgo) {
        jdbcTemplate.update(
                "UPDATE cars SET created_at = ? WHERE id = ?",
                java.time.LocalDateTime.now().minusHours(hoursAgo), carId);
    }

    @Test
    void bumpListing_freshlyCreatedListing_notYetEligible() {
        // Matches the stated rule exactly: the *first* bump also waits the full 24h from
        // creation — a listing can't be created and immediately bumped to the top.
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        assertNull(created.getBumpedAt());

        ApiException ex = assertThrows(
                ApiException.class, () -> carService.bumpListing(created.getId(), seller.getId()));
        assertEquals(ErrorCode.LISTING_BUMP_NOT_ELIGIBLE, ex.getErrorCode());
    }

    @Test
    void bumpListing_createdOver24hAgo_succeeds() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 25);

        CarResponse bumped = carService.bumpListing(created.getId(), seller.getId());

        assertNotNull(bumped.getBumpedAt());
        assertNotNull(carRepository.findById(created.getId()).orElseThrow().getBumpedAt());
    }

    @Test
    void bumpListing_byNonOwner_forbidden() {
        User seller = newBuyer();
        User stranger = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 25);

        ApiException ex = assertThrows(
                ApiException.class, () -> carService.bumpListing(created.getId(), stranger.getId()));
        assertEquals(ErrorCode.LISTING_NOT_OWNED, ex.getErrorCode());
    }

    @Test
    void bumpListing_pendingListing_rejectedAsWrongStatus() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        backdateCreatedAt(created.getId(), 25);

        ApiException ex = assertThrows(
                ApiException.class, () -> carService.bumpListing(created.getId(), seller.getId()));
        // the owner's own listing — a status error, not "not yours"
        assertEquals(ErrorCode.LISTING_BULK_NOT_APPLICABLE, ex.getErrorCode());
        assertEquals(CarStatus.PENDING_REVIEW, carRepository.findById(created.getId()).orElseThrow().getStatus());
    }

    @Test
    void bumpListing_beforeCooldownElapsed_rejected() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 25);
        carService.bumpListing(created.getId(), seller.getId());

        ApiException ex = assertThrows(
                ApiException.class, () -> carService.bumpListing(created.getId(), seller.getId()));
        assertEquals(ErrorCode.LISTING_BUMP_NOT_ELIGIBLE, ex.getErrorCode());
    }

    @Test
    void bumpListing_cooldownElapsed_succeedsAgain() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);

        Car car = carRepository.findById(created.getId()).orElseThrow();
        car.setBumpedAt(java.time.LocalDateTime.now().minusHours(25));
        carRepository.save(car);

        CarResponse bumped = carService.bumpListing(created.getId(), seller.getId());
        assertTrue(bumped.getBumpedAt().isAfter(car.getBumpedAt()));
    }

    @Test
    void bumpListing_expiredListing_reactivatesToActive() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.EXPIRED);
        backdateCreatedAt(created.getId(), 24 * 40); // 40 days — well past the 24h cooldown too

        CarResponse bumped = carService.bumpListing(created.getId(), seller.getId());

        assertEquals(CarStatus.ACTIVE, bumped.getStatus());
        assertNotNull(bumped.getBumpedAt());
    }

    // ─── Auto-expiry ────────────────────────────────────────────────────────

    @Test
    void expireStaleListings_activeOlderThan30Days_becomesExpired() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 24 * 31); // 31 days

        carService.expireStaleListings();

        assertEquals(CarStatus.EXPIRED, carRepository.findById(created.getId()).orElseThrow().getStatus());
    }

    @Test
    void expireStaleListings_activeWithin30Days_staysActive() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 24 * 10); // 10 days — well inside the window

        carService.expireStaleListings();

        assertEquals(CarStatus.ACTIVE, carRepository.findById(created.getId()).orElseThrow().getStatus());
    }

    @Test
    void expireStaleListings_recentBumpOnOldListing_staysActive() {
        // Created 60 days ago, but bumped 5 days ago — the bump resets the clock, exactly
        // like CatalogSort's effectiveRecency = COALESCE(bumped_at, created_at) already assumes.
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(created.getId(), 24 * 60);
        Car car = carRepository.findById(created.getId()).orElseThrow();
        car.setBumpedAt(java.time.LocalDateTime.now().minusDays(5));
        carRepository.save(car);

        carService.expireStaleListings();

        assertEquals(CarStatus.ACTIVE, carRepository.findById(created.getId()).orElseThrow().getStatus());
    }

    @Test
    void expireStaleListings_nonActiveStatus_untouched() {
        // Only ACTIVE listings are eligible for auto-expiry — a stale PENDING_REVIEW (e.g.
        // stuck in moderation) must never be silently flipped to EXPIRED.
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        backdateCreatedAt(created.getId(), 24 * 45);

        carService.expireStaleListings();

        assertEquals(CarStatus.PENDING_REVIEW, carRepository.findById(created.getId()).orElseThrow().getStatus());
    }

    @Test
    @SuppressWarnings("unchecked")
    void expireStaleListings_revalidatesTheExpiredPages_onlyThose() {
        // 2026-11-17: the bulk update told nobody — the page stayed cached as live and IndexNow
        // (pinged by the frontend revalidate route) never heard of the expiry.
        User seller = newBuyer();
        CarResponse stale = create(seller, validRequest());
        carService.updateStatus(stale.getId(), CarStatus.ACTIVE);
        backdateCreatedAt(stale.getId(), 24 * 31);
        CarResponse fresh = create(seller, validRequest());
        carService.updateStatus(fresh.getId(), CarStatus.ACTIVE);
        String staleSlug = carRepository.findById(stale.getId()).orElseThrow().getSlug();
        String freshSlug = carRepository.findById(fresh.getId()).orElseThrow().getSlug();
        org.mockito.Mockito.clearInvocations(frontendRevalidateService);

        carService.expireStaleListings();

        org.mockito.ArgumentCaptor<List<String>> paths = org.mockito.ArgumentCaptor.forClass(List.class);
        org.mockito.ArgumentCaptor<List<String>> tags = org.mockito.ArgumentCaptor.forClass(List.class);
        org.mockito.Mockito.verify(frontendRevalidateService, org.mockito.Mockito.atLeastOnce())
                .revalidate(paths.capture(), tags.capture());
        List<String> allPaths = paths.getAllValues().stream().flatMap(List::stream).toList();
        List<String> allTags = tags.getAllValues().stream().flatMap(List::stream).toList();
        assertTrue(allPaths.contains("/elanlar/" + staleSlug), "the expired page is revalidated");
        assertTrue(allTags.contains("car:" + staleSlug));
        assertTrue(allTags.contains("seo:sitemap"), "the sitemap drops it");
        assertTrue(!allPaths.contains("/elanlar/" + freshSlug), "a live listing is left alone");
    }

    // ─── Dealer storefront ─────────────────────────────────────────────────

    @Test
    void getDealerCars_excludesByOrderListingsWhenFeatureFlagOff() {
        User seller = newBuyer();
        seller.setRole(Role.DEALER);
        userRepository.save(seller);

        Dealer dealer = new Dealer();
        dealer.setUser(seller);
        dealer.setCompanyName("Storefront Test Dealer");
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setSalonStatus(SalonStatus.ACTIVE);
        dealer.setOperatesSalon(true);
        dealer = dealerRepository.save(dealer);

        CarResponse stock = carService.updateStatus(create(seller, validRequest()).getId(), CarStatus.ACTIVE);
        CarResponse order = carService.updateStatus(create(seller, validRequest()).getId(), CarStatus.ACTIVE);
        jdbcTemplate.update("UPDATE cars SET dealer_id = ? WHERE id = ?", dealer.getId(), stock.getId());
        jdbcTemplate.update(
                "UPDATE cars SET dealer_id = ?, available_by_order = true WHERE id = ?",
                dealer.getId(),
                order.getId());

        var page = carService.getDealerCars(dealer.getId(), CarStatus.ACTIVE, PageRequest.of(0, 20));

        assertEquals(1, page.getTotalElements());
        assertEquals(stock.getId(), page.getContent().getFirst().getId());
        assertTrue(Boolean.FALSE.equals(page.getContent().getFirst().getAvailableByOrder())
                || page.getContent().getFirst().getAvailableByOrder() == null);
    }

    // ─── Sold / delete ──────────────────────────────────────────────────────

    @Test
    void markAsSold_owner_setsSold_nonOwner_forbidden() {
        User seller = newBuyer();
        User stranger = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);

        ApiException ex = assertThrows(
                ApiException.class,
                () -> carService.markAsSold(created.getId(), stranger.getId()));
        assertEquals(ErrorCode.LISTING_NOT_OWNED, ex.getErrorCode());

        CarResponse sold = carService.markAsSold(created.getId(), seller.getId());
        assertEquals(CarStatus.SOLD, sold.getStatus());
    }

    @Test
    void markAsSold_expiredListing_becomesSold() {
        User seller = newBuyer();
        CarResponse created = create(seller, validRequest());
        carService.updateStatus(created.getId(), CarStatus.EXPIRED);

        assertEquals(CarStatus.SOLD, carService.markAsSold(created.getId(), seller.getId()).getStatus());
    }

    @Test
    void markAsSold_notLiveListing_rejected_andStaysOutOfPublicView() {
        // SOLD is publicly visible — selling a pending, rejected, draft or already-sold listing
        // would publish it without moderation (audit 2026-11-10).
        User seller = newBuyer();
        for (CarStatus status : List.of(CarStatus.PENDING_REVIEW, CarStatus.REJECTED, CarStatus.DRAFT,
                CarStatus.ARCHIVED, CarStatus.SOLD)) {
            CarResponse created = create(seller, validRequest());
            carService.updateStatus(created.getId(), status);

            ApiException ex = assertThrows(
                    ApiException.class,
                    () -> carService.markAsSold(created.getId(), seller.getId()),
                    status.name());
            assertEquals(ErrorCode.LISTING_BULK_NOT_APPLICABLE, ex.getErrorCode(), status.name());
            assertEquals(status, carRepository.findById(created.getId()).orElseThrow().getStatus(), status.name());
        }
    }

    @Test
    void deleteCar_nonOwner_forbidden_owner_deletes() {
        User seller = newBuyer();
        User stranger = newBuyer();
        CarResponse created = create(seller, validRequest());

        ApiException ex = assertThrows(
                ApiException.class,
                () -> carService.deleteCar(created.getId(), stranger.getId(), false));
        assertEquals(ErrorCode.LISTING_NOT_OWNED, ex.getErrorCode());

        org.mockito.Mockito.clearInvocations(frontendRevalidateService);
        carService.deleteCar(created.getId(), seller.getId(), false);
        assertTrue(carRepository.findById(created.getId()).isEmpty());
        // the deleted listing leaves the cached public pages at once
        org.mockito.Mockito.verify(frontendRevalidateService).revalidateCarListing(
                org.mockito.ArgumentMatchers.<Car>argThat(car -> created.getId().equals(car.getId())));
    }

    // ─── Owner stats (detail view) ──────────────────────────────────────────

    @Test
    void getCarById_privateSeller_includesOwnerCreatedAtAndActiveListingCount() {
        User seller = newBuyer();
        CarResponse first = carService.updateStatus(create(seller, validRequest()).getId(), CarStatus.ACTIVE);
        carService.updateStatus(create(seller, validRequest()).getId(), CarStatus.ACTIVE);

        CarResponse detail = carService.getCarById(first.getId(), null);

        assertEquals(seller.getCreatedAt(), detail.getOwnerCreatedAt());
        assertEquals(2L, detail.getOwnerActiveListingCount());
    }

    @Test
    void getCarById_dealerListing_leavesOwnerStatsNull() {
        User dealerUser = newBuyer();
        dealerUser.setRole(Role.DEALER);
        userRepository.save(dealerUser);

        Dealer dealer = new Dealer();
        dealer.setUser(dealerUser);
        dealer.setCompanyName("Stats Test Dealer " + System.nanoTime());
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setSalonStatus(SalonStatus.ACTIVE);
        dealer.setOperatesSalon(true);
        dealer = dealerRepository.save(dealer);

        CarResponse created = carService.updateStatus(create(dealerUser, validRequest()).getId(), CarStatus.ACTIVE);
        jdbcTemplate.update("UPDATE cars SET dealer_id = ?, owner_id = NULL WHERE id = ?", dealer.getId(), created.getId());

        CarResponse detail = carService.getCarById(created.getId(), null);

        assertNull(detail.getOwnerCreatedAt());
        assertNull(detail.getOwnerActiveListingCount());

        // owner_id is null on a dealer car, so the @AfterEach owner-scoped cleanup can't
        // reach it directly — explicit cleanup rather than relying on an FK cascade.
        jdbcTemplate.update("DELETE FROM car_media WHERE car_id = ?", created.getId());
        jdbcTemplate.update("DELETE FROM cars WHERE id = ?", created.getId());
    }
}
