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
import com.cars.mobile.MobileListingPolicyResponse;
import com.cars.mobile.MobileListingPolicyService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Sifarişlə is a per-listing dealer choice (any make). Private sellers and inactive
 * salons cannot mark a listing as by-order. Own SpringBootTest with the feature flag
 * forced on, separate from CarServiceIntegrationTest (which relies on the default
 * off-flag behaviour for its own coverage).
 */
@SpringBootTest(properties = "app.product.order-listings-enabled=true")
class CarServiceOrderListingIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private com.cars.dealer.DealerBrandAuthorizationRepository authorizationRepository;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private com.cars.media.MediaUploadRegistry uploadRegistry;
    @Autowired private MobileListingPolicyService mobileListingPolicyService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update(
                    "DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)",
                    userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newDealerUser() {
        User user = userRepository.save(User.builder()
                .email("order-listing-test-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Order")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private User newBuyer() {
        User user = userRepository.save(User.builder()
                .email("order-buyer-test-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Personal")
                .lastName("Seller")
                .phone("+99450" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Dealer newDealer(User user, SalonStatus salonStatus) {
        Dealer dealer = new Dealer();
        dealer.setUser(user);
        dealer.setCompanyName("Order Listing Test Co");
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setSalonStatus(salonStatus);
        dealer.setOperatesSalon(true);
        return dealerRepository.save(dealer);
    }

    /** Unique year+mileage per call so ListingAbuseGuard's near-duplicate check never trips.
     * Sifarişlə requires >= 7 photos (LISTING_ORDER_MIN_PHOTOS). */
    private CreateCarRequest orderRequest(String make) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake(make);
        request.setModel("Test Model");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Order Tester");
        request.setContactPhone("+994511234567");
        request.setAvailableByOrder(true);
        request.setCustomsIncluded(true);
        // Matches MediaService's owned-upload path shape ({userId}/photos/{file}) so
        // attachMedia's ownership/path check passes — the actual bytes don't need to exist on
        // disk, dimension probing is best-effort and silently no-ops on a missing file.
        List<String> imageUrls = new ArrayList<>();
        String draft = java.util.UUID.randomUUID().toString();
        for (int i = 1; i <= 7; i++) {
            // a guest's confirmed draft upload, claimed by the account that publishes (MEDIA-SEC-004/005)
            String key = "draft-" + draft + "/photos/order-test-" + i + ".jpg";
            uploadRegistry.registerPending(key, null, draft, "IMAGE");
            uploadRegistry.markConfirmed(key, "IMAGE", 1024, 768);
            imageUrls.add("http://localhost:8080/media/files/" + key);
        }
        request.setImageUrls(imageUrls);
        return request;
    }

    @Test
    void activeShowroom_canMarkAnyMakeAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        // 2026-11-04: customs is never in a by-order price — the system computes it.
        assertEquals(Boolean.FALSE, created.getCustomsIncluded());
    }

    @Test
    void byOrder_persistsCustomsNotIncluded() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setCustomsIncluded(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertFalse(Boolean.TRUE.equals(created.getCustomsIncluded()));
    }

    @Test
    void turningOffByOrder_clearsCustoms() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());
        CreateCarRequest update = orderRequest("Hyundai");
        update.setAvailableByOrder(false);
        update.setCustomsIncluded(true);

        CarResponse saved = carService.updateCar(created.getId(), update, user.getId());

        assertFalse(Boolean.TRUE.equals(saved.getAvailableByOrder()));
        assertEquals(null, saved.getCustomsIncluded());
    }

    /** 2026-11-04: a by-order price is always a delivered-to-Baku price — shipping is in it and
     * customs is not, whatever a client sends; the system computes customs. */
    @Test
    void byOrder_customsNeverInThePrice_shippingAlwaysIncluded_whateverAClientSends() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        // Four listings (the create rate limit allows no more here): each customs answer, and a
        // client's shipping answer true / false / absent — shipping is stored as included every time.
        Object[][] cases = {{true, false}, {false, true}, {true, null}, {false, false}};
        int year = 2016;
        for (Object[] c : cases) {
            boolean customs = (Boolean) c[0];
            Boolean transport = (Boolean) c[1];
            CreateCarRequest request = orderRequest("Hyundai");
            // A distinct year per listing: random year + mileage occasionally made two of them
            // near-duplicates of each other (same seller), which the abuse guard rightly refuses.
            request.setYear(year++);
            request.setCustomsIncluded(customs);
            request.setTransportIncluded(transport);
            CarResponse created = carService.createCar(request, user.getId());
            assertEquals(Boolean.FALSE, created.getCustomsIncluded(), "customs " + customs + "/" + transport);
            assertEquals(Boolean.TRUE, created.getTransportIncluded(), "transport " + customs + "/" + transport);
        }
    }

    @Test
    void byOrder_noCustomsAnswer_isValid_andStoredAsNotIncluded() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setCustomsIncluded(null);
        CarResponse created = carService.createCar(request, user.getId());

        assertEquals(Boolean.FALSE, created.getCustomsIncluded());
        assertEquals(Boolean.TRUE, created.getTransportIncluded());
        assertEquals(com.cars.customs.CustomsOrigin.OTHER, created.getCustomsOrigin());
    }

    @Test
    void byOrder_persistsDealerChosenOrigin_defaultOther() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CreateCarRequest freeTrade = orderRequest("Hyundai");
        freeTrade.setCustomsOrigin(com.cars.customs.CustomsOrigin.FREE_TRADE);
        assertEquals(com.cars.customs.CustomsOrigin.FREE_TRADE,
                carService.createCar(freeTrade, user.getId()).getCustomsOrigin());

        CreateCarRequest unspecified = orderRequest("Hyundai");
        unspecified.setCustomsOrigin(null);
        assertEquals(com.cars.customs.CustomsOrigin.OTHER,
                carService.createCar(unspecified, user.getId()).getCustomsOrigin());
    }

    @Test
    void turningOffByOrder_clearsAllOrderFields() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setCustomsIncluded(true);
        request.setTransportIncluded(true);
        request.setCustomsOrigin(com.cars.customs.CustomsOrigin.FREE_TRADE);
        CarResponse created = carService.createCar(request, user.getId());

        CreateCarRequest update = orderRequest("Hyundai");
        update.setAvailableByOrder(false);
        update.setCustomsIncluded(true);
        update.setTransportIncluded(true);
        CarResponse saved = carService.updateCar(created.getId(), update, user.getId());

        assertEquals(null, saved.getCustomsIncluded());
        assertEquals(null, saved.getTransportIncluded());
        assertEquals(null, saved.getCustomsOrigin());
    }

    @Test
    void inactiveShowroom_cannotMarkAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.NONE);

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void draftShowroom_cannotMarkAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.DRAFT);

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void inactiveDealer_inStockListing_hasNoSalonChip() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.NONE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertEquals(null, created.getCustomsIncluded());
        assertFalse(Boolean.TRUE.equals(created.getHasShowroom()));
    }

    @Test
    void activeShowroom_inStockListing_isNotForcedByOrder_andGetsSalonChip() {
        User user = newDealerUser();
        newDealer(user, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getHasShowroom()),
                "any live dealer in-stock listing gets the Salon stamp");
    }

    @Test
    void buyer_vs_showroom_matrix_matchesMobilePolicyAndServerEnforcement() {
        User buyer = newBuyer();
        MobileListingPolicyResponse buyerPolicy = mobileListingPolicyService.getPolicy(buyer);
        assertEquals(MobileListingPolicyResponse.SellerType.PERSONAL, buyerPolicy.sellerType());
        assertTrue(buyerPolicy.listingCreationAllowed());
        assertTrue(buyerPolicy.eligibleOrderMakes().isEmpty());
        ApiException buyerOrderError = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Kia"), buyer.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, buyerOrderError.getErrorCode());

        User showroomUser = newDealerUser();
        newDealer(showroomUser, SalonStatus.ACTIVE);
        User persistedShowroom = userRepository.findById(showroomUser.getId()).orElseThrow();
        MobileListingPolicyResponse showroomPolicy = mobileListingPolicyService.getPolicy(persistedShowroom);
        assertEquals(MobileListingPolicyResponse.SellerType.SHOWROOM, showroomPolicy.sellerType());
        assertFalse(showroomPolicy.orderListingRequired());
        assertTrue(showroomPolicy.eligibleOrderMakes().isEmpty());

        // by-order listing → Sifarişlə, no Salon stamp
        CarResponse showroomOrder = carService.createCar(orderRequest("Hyundai"), showroomUser.getId());
        assertTrue(Boolean.TRUE.equals(showroomOrder.getAvailableByOrder()));
        assertFalse(Boolean.TRUE.equals(showroomOrder.getHasShowroom()));

        // in-stock listing of the same live dealer → Salon stamp
        CreateCarRequest inStockRequest = orderRequest("Kia");
        inStockRequest.setAvailableByOrder(false);
        CarResponse inStock = carService.createCar(inStockRequest, showroomUser.getId());
        assertFalse(Boolean.TRUE.equals(inStock.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(inStock.getHasShowroom()),
                "any live dealer in-stock listing is a Salon listing");
    }

    private void grantOfficial(Dealer dealer, String make, com.cars.dealer.DealerBrandAuthorizationStatus status) {
        com.cars.dealer.DealerBrandAuthorization grant = new com.cars.dealer.DealerBrandAuthorization();
        grant.setDealer(dealer);
        grant.setMake(make);
        grant.setAuthorizationType(com.cars.dealer.DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE);
        grant.setStatus(status);
        authorizationRepository.save(grant);
    }

    @Test
    void officialDealer_inStockListing_ofAGrantedMake_stampsBothOfficialAndShowroom() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, SalonStatus.ACTIVE);
        dealer.setOfficialRepresentative(true);
        dealerRepository.save(dealer);
        grantOfficial(dealer, "BMW", com.cars.dealer.DealerBrandAuthorizationStatus.ACTIVE);

        CreateCarRequest request = orderRequest("bmw"); // the grant matches case-insensitively
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getIsOfficial()), "in-stock listing of a granted make is official");
        assertTrue(Boolean.TRUE.equals(created.getHasShowroom()), "in-stock listing also gets Salon stamp");
    }

    @Test
    void officialDealer_inStockListing_ofAMakeWithoutGrant_isNotOfficial() {
        // Before 2026-11-14 every in-stock make of an official dealer got Rəsmi.
        User user = newDealerUser();
        Dealer dealer = newDealer(user, SalonStatus.ACTIVE);
        dealer.setOfficialRepresentative(true);
        dealerRepository.save(dealer);
        grantOfficial(dealer, "BMW", com.cars.dealer.DealerBrandAuthorizationStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Toyota");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getIsOfficial()), "a make the dealer holds no grant for is not official");
        assertTrue(Boolean.TRUE.equals(created.getHasShowroom()), "still a live salon's in-stock listing");
    }

    @Test
    void officialDealer_revokedOrPendingGrant_isNotOfficial() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, SalonStatus.ACTIVE);
        dealer.setOfficialRepresentative(true);
        dealerRepository.save(dealer);
        grantOfficial(dealer, "BMW", com.cars.dealer.DealerBrandAuthorizationStatus.REVOKED);
        grantOfficial(dealer, "Kia", com.cars.dealer.DealerBrandAuthorizationStatus.PENDING);

        CreateCarRequest bmw = orderRequest("BMW");
        bmw.setAvailableByOrder(false);
        CreateCarRequest kia = orderRequest("Kia");
        kia.setAvailableByOrder(false);

        assertFalse(Boolean.TRUE.equals(carService.createCar(bmw, user.getId()).getIsOfficial()));
        assertFalse(Boolean.TRUE.equals(carService.createCar(kia, user.getId()).getIsOfficial()));
    }

    @Test
    void grantWithoutOfficialFlag_isNotOfficial() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, SalonStatus.ACTIVE);
        grantOfficial(dealer, "BMW", com.cars.dealer.DealerBrandAuthorizationStatus.ACTIVE);

        CreateCarRequest request = orderRequest("BMW");
        request.setAvailableByOrder(false);

        assertFalse(Boolean.TRUE.equals(carService.createCar(request, user.getId()).getIsOfficial()),
                "an admin who switched the dealer's Rəsmi off keeps it off, grants or not");
    }

    @Test
    void officialDealer_byOrderListing_stampsOrder_andNotOfficial() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, SalonStatus.ACTIVE);
        dealer.setOfficialRepresentative(true);
        dealerRepository.save(dealer);

        CreateCarRequest request = orderRequest("BMW");
        request.setAvailableByOrder(true);
        request.setCustomsIncluded(true);
        CarResponse created = carService.createCar(request, user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertFalse(Boolean.TRUE.equals(created.getIsOfficial()), "by-order listing is never marked official");
        assertFalse(Boolean.TRUE.equals(created.getHasShowroom()), "by-order listing never gets Salon stamp");
    }
}
