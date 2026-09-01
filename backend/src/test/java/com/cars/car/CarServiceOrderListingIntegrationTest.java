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
    @Autowired private JdbcTemplate jdbcTemplate;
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

    private Dealer newDealer(User user, DealerBusinessType businessType, SalonStatus salonStatus) {
        Dealer dealer = new Dealer();
        dealer.setUser(user);
        dealer.setCompanyName("Order Listing Test Co");
        dealer.setBusinessType(businessType);
        dealer.setSalonStatus(salonStatus);
        boolean physicalSalon = businessType != DealerBusinessType.IMPORTER;
        dealer.setOperatesSalon(physicalSalon);
        if (!physicalSalon) {
            dealer.setVerified(true);
        }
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
        for (int i = 1; i <= 7; i++) {
            imageUrls.add("http://localhost:8080/media/files/999999/photos/order-test-" + i + ".jpg");
        }
        request.setImageUrls(imageUrls);
        return request;
    }

    @Test
    void activeShowroom_canMarkAnyMakeAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getCustomsIncluded()));
    }

    @Test
    void byOrder_withoutCustoms_rejected() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setCustomsIncluded(null);

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(request, user.getId()));
        assertEquals(ErrorCode.LISTING_CUSTOMS_REQUIRED, ex.getErrorCode());
    }

    @Test
    void byOrder_persistsCustomsNotIncluded() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setCustomsIncluded(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertFalse(Boolean.TRUE.equals(created.getCustomsIncluded()));
    }

    @Test
    void turningOffByOrder_clearsCustoms() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());
        CreateCarRequest update = orderRequest("Hyundai");
        update.setAvailableByOrder(false);
        update.setCustomsIncluded(true);

        CarResponse saved = carService.updateCar(created.getId(), update, user.getId());

        assertFalse(Boolean.TRUE.equals(saved.getAvailableByOrder()));
        assertEquals(null, saved.getCustomsIncluded());
    }

    @Test
    void inactiveShowroom_cannotMarkAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.NONE);

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void nonSalon_canCreateOptionalOrderListing() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.IMPORTER, SalonStatus.ACTIVE);

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());
        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getCustomsIncluded()));
    }

    @Test
    void nonSalon_inactive_cannotMarkAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.IMPORTER, SalonStatus.DRAFT);

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void inactiveDealer_inStockListing_hasNoSalonChip() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.NONE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertEquals(null, created.getCustomsIncluded());
        assertFalse(Boolean.TRUE.equals(created.getHasShowroom()));
    }

    @Test
    void nonSalon_inStockListing_isNotForcedByOrder_andGetsSalonChip() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.IMPORTER, SalonStatus.ACTIVE);

        CreateCarRequest request = orderRequest("Hyundai");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getHasShowroom()),
                "any live dealer in-stock listing gets the Salon stamp");
    }

    @Test
    void buyer_showroom_importer_matrix_matchesMobilePolicyAndServerEnforcement() {
        User buyer = newBuyer();
        MobileListingPolicyResponse buyerPolicy = mobileListingPolicyService.getPolicy(buyer);
        assertEquals(MobileListingPolicyResponse.SellerType.PERSONAL, buyerPolicy.sellerType());
        assertTrue(buyerPolicy.listingCreationAllowed());
        assertTrue(buyerPolicy.eligibleOrderMakes().isEmpty());
        ApiException buyerOrderError = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Kia"), buyer.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, buyerOrderError.getErrorCode());

        User showroomUser = newDealerUser();
        newDealer(showroomUser, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
        User persistedShowroom = userRepository.findById(showroomUser.getId()).orElseThrow();
        MobileListingPolicyResponse showroomPolicy = mobileListingPolicyService.getPolicy(persistedShowroom);
        assertEquals(MobileListingPolicyResponse.SellerType.SHOWROOM, showroomPolicy.sellerType());
        CarResponse showroomOrder = carService.createCar(orderRequest("Hyundai"), showroomUser.getId());
        assertTrue(Boolean.TRUE.equals(showroomOrder.getAvailableByOrder()));
        assertFalse(Boolean.TRUE.equals(showroomOrder.getHasShowroom()));

        User importerUser = newDealerUser();
        newDealer(importerUser, DealerBusinessType.IMPORTER, SalonStatus.ACTIVE);
        User persistedImporter = userRepository.findById(importerUser.getId()).orElseThrow();
        MobileListingPolicyResponse importerPolicy = mobileListingPolicyService.getPolicy(persistedImporter);
        assertEquals(MobileListingPolicyResponse.SellerType.IMPORTER, importerPolicy.sellerType());
        assertFalse(importerPolicy.orderListingRequired());
        assertTrue(importerPolicy.eligibleOrderMakes().isEmpty());

        CreateCarRequest importerRequest = orderRequest("Kia");
        importerRequest.setAvailableByOrder(false);
        CarResponse inStock = carService.createCar(importerRequest, importerUser.getId());
        assertFalse(Boolean.TRUE.equals(inStock.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(inStock.getHasShowroom()),
                "live importer in-stock listing is a Salon listing");
    }

    @Test
    void officialDealer_inStockListing_stampsBothOfficialAndShowroom() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
        dealer.setOfficialRepresentative(true);
        dealerRepository.save(dealer);

        CreateCarRequest request = orderRequest("BMW");
        request.setAvailableByOrder(false);
        CarResponse created = carService.createCar(request, user.getId());

        assertFalse(Boolean.TRUE.equals(created.getAvailableByOrder()));
        assertTrue(Boolean.TRUE.equals(created.getIsOfficial()), "in-stock listing of official dealer is official");
        assertTrue(Boolean.TRUE.equals(created.getHasShowroom()), "in-stock listing also gets Salon stamp");
    }

    @Test
    void officialDealer_byOrderListing_stampsOrder_andNotOfficial() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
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
