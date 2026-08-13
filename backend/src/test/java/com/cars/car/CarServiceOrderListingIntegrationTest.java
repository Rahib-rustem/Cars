package com.cars.car;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBrandAuthorization;
import com.cars.dealer.DealerBrandAuthorizationRepository;
import com.cars.dealer.DealerBrandAuthorizationStatus;
import com.cars.dealer.DealerBrandAuthorizationType;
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
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Both a Showroom and an Importer are restricted to the specific makes they're admin-approved
 * for (a per-brand ORDER_LISTING authorization, submitted on the business application — required
 * for an Importer, optional for a Showroom — and auto-granted on approval). Own SpringBootTest
 * with the feature flag forced on, separate from CarServiceIntegrationTest (which relies on the
 * default off-flag behaviour for its own coverage).
 */
@SpringBootTest(properties = "app.product.order-listings-enabled=true")
class CarServiceOrderListingIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerBrandAuthorizationRepository brandAuthorizationRepository;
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
        return dealerRepository.save(dealer);
    }

    private void grantOrderListingAuthorization(Dealer dealer, String make) {
        DealerBrandAuthorization authorization = new DealerBrandAuthorization();
        authorization.setDealer(dealer);
        authorization.setMake(make);
        authorization.setAuthorizationType(DealerBrandAuthorizationType.ORDER_LISTING);
        authorization.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
        brandAuthorizationRepository.save(authorization);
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
    void activeShowroom_withApprovedMake_canMarkThatMakeAsOrderListing() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
        grantOrderListingAuthorization(dealer, "Hyundai");

        CarResponse created = carService.createCar(orderRequest("Hyundai"), user.getId());

        assertTrue(Boolean.TRUE.equals(created.getAvailableByOrder()));
    }

    @Test
    void activeShowroom_withoutApprovedMake_cannotMarkAsOrderListing() {
        User user = newDealerUser();
        newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
        // Deliberately never granted a DealerBrandAuthorization for this make.

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void inactiveShowroom_cannotMarkAsOrderListing_evenWithAnApprovedMake() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, DealerBusinessType.SHOWROOM, SalonStatus.NONE);
        grantOrderListingAuthorization(dealer, "Hyundai");

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
    }

    @Test
    void importer_restrictedToApprovedMakes_evenThoughEveryListingIsForcedByOrder() {
        User user = newDealerUser();
        Dealer dealer = newDealer(user, DealerBusinessType.IMPORTER, SalonStatus.NONE);
        grantOrderListingAuthorization(dealer, "Kia");

        // Approved make: succeeds.
        CarResponse approved = carService.createCar(orderRequest("Kia"), user.getId());
        assertTrue(Boolean.TRUE.equals(approved.getAvailableByOrder()));

        // Unapproved make: rejected, exactly like an unapproved Showroom make.
        ApiException ex = assertThrows(ApiException.class,
                () -> carService.createCar(orderRequest("Hyundai"), user.getId()));
        assertEquals(ErrorCode.LISTING_ORDER_NOT_AUTHORIZED, ex.getErrorCode());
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
        Dealer showroom = newDealer(showroomUser, DealerBusinessType.SHOWROOM, SalonStatus.ACTIVE);
        grantOrderListingAuthorization(showroom, "Hyundai");
        User persistedShowroom = userRepository.findById(showroomUser.getId()).orElseThrow();
        MobileListingPolicyResponse showroomPolicy = mobileListingPolicyService.getPolicy(persistedShowroom);
        assertEquals(MobileListingPolicyResponse.SellerType.SHOWROOM, showroomPolicy.sellerType());
        assertEquals(List.of("Hyundai"), showroomPolicy.eligibleOrderMakes());
        assertTrue(Boolean.TRUE.equals(
                carService.createCar(orderRequest("Hyundai"), showroomUser.getId()).getAvailableByOrder()));

        User importerUser = newDealerUser();
        Dealer importer = newDealer(importerUser, DealerBusinessType.IMPORTER, SalonStatus.NONE);
        grantOrderListingAuthorization(importer, "Kia");
        User persistedImporter = userRepository.findById(importerUser.getId()).orElseThrow();
        MobileListingPolicyResponse importerPolicy = mobileListingPolicyService.getPolicy(persistedImporter);
        assertEquals(MobileListingPolicyResponse.SellerType.IMPORTER, importerPolicy.sellerType());
        assertTrue(importerPolicy.orderListingRequired());
        assertEquals(List.of("Kia"), importerPolicy.eligibleOrderMakes());

        CreateCarRequest importerRequest = orderRequest("Kia");
        importerRequest.setAvailableByOrder(false);
        assertTrue(Boolean.TRUE.equals(
                carService.createCar(importerRequest, importerUser.getId()).getAvailableByOrder()));
    }
}
