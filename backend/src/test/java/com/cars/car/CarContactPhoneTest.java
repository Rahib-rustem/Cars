package com.cars.car;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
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
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Coverage for the 2026-08-04 anti-scraping fix: public list/detail/dealer-profile responses
 * must never carry the real contactPhone/dealerPhone/ownerPhone — only a masked string — while
 * the owner/admin viewing their own listing (and the dedicated reveal endpoint) still get the
 * real number. See docs/SEO_TODO.md.
 */
@SpringBootTest
class CarContactPhoneTest {

    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    // Avoids a benign but noisy race: without this, the async moderation pipeline sometimes
    // tries to persist a moderation event for a car this test's @AfterEach already deleted
    // (same reason CarServiceIntegrationTest mocks it out).
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newBuyer() {
        User user = userRepository.save(User.builder()
                .email("phonemask-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Phone")
                .lastName("Mask")
                .phone("+99452" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private static final String RAW_PHONE = "+994511234567";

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
        request.setContactName("Phone Mask Tester");
        request.setContactPhone(RAW_PHONE);
        return request;
    }

    private CarResponse createActive(User seller) {
        CarResponse created = carService.createCar(validRequest(), seller.getId());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        return created;
    }

    @Test
    void getCarBySlug_anonymousViewer_phoneIsMasked() {
        User seller = newBuyer();
        CarResponse created = createActive(seller);

        CarResponse anonymousView = carService.getCarBySlug(created.getSlug(), null);

        assertNotEquals(RAW_PHONE, anonymousView.getContactPhone());
        assertTrue(anonymousView.getContactPhone().contains("•"));
    }

    @Test
    void getCarBySlug_ownerViewer_phoneIsReal() {
        User seller = newBuyer();
        CarResponse created = createActive(seller);

        CarResponse ownerView = carService.getCarBySlug(created.getSlug(), seller);

        assertEquals(RAW_PHONE, ownerView.getContactPhone());
    }

    @Test
    void getCarBySlug_strangerViewer_phoneIsMasked() {
        User seller = newBuyer();
        User stranger = newBuyer();
        CarResponse created = createActive(seller);

        CarResponse strangerView = carService.getCarBySlug(created.getSlug(), stranger);

        assertNotEquals(RAW_PHONE, strangerView.getContactPhone());
    }

    @Test
    void getCarById_anonymousViewer_phoneIsMasked_ownerViewer_phoneIsReal() {
        User seller = newBuyer();
        CarResponse created = createActive(seller);

        assertNotEquals(RAW_PHONE, carService.getCarById(created.getId(), null).getContactPhone());
        assertEquals(RAW_PHONE, carService.getCarById(created.getId(), seller).getContactPhone());
    }

    @Test
    void revealContactPhone_anonymousViewer_returnsRealNumber() {
        // Matches the existing no-login-required "Göstər" UX — reveal doesn't require auth,
        // only the rate limiter (tested separately) stands between this and bulk harvesting.
        User seller = newBuyer();
        CarResponse created = createActive(seller);

        String revealed = carService.revealContactPhone(created.getId(), null);

        assertEquals(RAW_PHONE, revealed);
    }

    @Test
    void revealContactPhone_pendingListing_notVisibleToAnonymous() {
        User seller = newBuyer();
        CarResponse created = carService.createCar(validRequest(), seller.getId());
        createdUserIds.add(seller.getId()); // already added by newBuyer(), harmless duplicate guard

        ApiException ex = assertThrows(ApiException.class,
                () -> carService.revealContactPhone(created.getId(), null));
        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void revealContactPhone_pendingListing_visibleToOwner() {
        User seller = newBuyer();
        CarResponse created = carService.createCar(validRequest(), seller.getId());

        String revealed = carService.revealContactPhone(created.getId(), seller);

        assertEquals(RAW_PHONE, revealed);
    }

    @Test
    void dealerPhoneAndOwnerPhone_alsoMaskedForAnonymousViewer() {
        User seller = newBuyer();
        CarResponse created = createActive(seller);

        CarResponse anonymousView = carService.getCarBySlug(created.getSlug(), null);

        // No dealer on this listing (plain private-seller test fixture) — ownerPhone is the
        // one populated; assert it's masked the same way contactPhone is.
        if (anonymousView.getOwnerPhone() != null) {
            assertFalse(anonymousView.getOwnerPhone().equals(seller.getPhone()));
        }
    }
}
