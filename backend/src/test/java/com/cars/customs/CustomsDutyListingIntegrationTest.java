package com.cars.customs;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import com.cars.car.Transmission;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * The duty snapshot on a by-order listing is computed server-side after commit, never taken
 * from the client, and never blocks or fails the save. The government client is mocked
 * (default {@code Optional.empty()}, so the real after-commit async run is a harmless no-op);
 * each test then drives {@link CustomsDutyRecalculator#recalculate} synchronously.
 */
@SpringBootTest(properties = {
        "app.product.order-listings-enabled=true",
        "app.customs.enabled=true",
})
class CustomsDutyListingIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private CustomsDutyRecalculator recalculator;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private com.cars.media.MediaUploadRegistry uploadRegistry;
    @Autowired private com.cars.car.CarRepository carRepository;

    @MockitoBean private CustomsDutyGovApiClient govClient;
    @MockitoBean private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User activeDealer() {
        User user = userRepository.save(User.builder()
                .email("customs-test-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Customs")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        Dealer dealer = new Dealer();
        dealer.setUser(user);
        dealer.setCompanyName("Customs Test Co");
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setSalonStatus(SalonStatus.ACTIVE);
        dealer.setOperatesSalon(true);
        dealerRepository.save(dealer);
        return user;
    }

    /** Unique year+mileage per call so ListingAbuseGuard's near-duplicate check never trips. */
    private CreateCarRequest request(boolean byOrder) {
        CreateCarRequest r = new CreateCarRequest();
        r.setMake("Hyundai");
        r.setModel("Customs Model");
        r.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        r.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        r.setPriceCurrency(PriceCurrency.USD);
        r.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        r.setColor("Ağ");
        r.setFuelType(FuelType.GASOLINE);
        r.setEngineSize(2000);
        r.setTransmission(Transmission.AUTOMATIC);
        r.setCondition(CarCondition.USED);
        r.setLocation("Bakı");
        r.setContactName("Customs Tester");
        r.setContactPhone("+994511234567");
        r.setAvailableByOrder(byOrder);
        r.setCustomsIncluded(byOrder ? Boolean.FALSE : null);
        List<String> imageUrls = new ArrayList<>();
        String draft = java.util.UUID.randomUUID().toString();
        for (int i = 1; i <= 7; i++) {
            // a guest's confirmed draft upload, claimed by the account that publishes (MEDIA-SEC-004/005)
            String key = "draft-" + draft + "/photos/customs-test-" + i + ".jpg";
            uploadRegistry.registerPending(key, null, draft, "IMAGE");
            uploadRegistry.markConfirmed(key, "IMAGE", 1024, 768);
            imageUrls.add("http://localhost:8080/media/files/" + key);
        }
        r.setImageUrls(imageUrls);
        return r;
    }

    private static CustomsDutyGovApiClient.GovDutyResult gov(String total) {
        return new CustomsDutyGovApiClient.GovDutyResult(
                new BigDecimal(total), new BigDecimal("34000"), new BigDecimal("1.7"),
                List.of(new DutyLineItem("32", "ƏDV", new BigDecimal("6233.4")),
                        new DutyLineItem("30", "Aksiz", new BigDecimal("600"))));
    }

    private Map<String, Object> row(Long carId) {
        return jdbcTemplate.queryForMap(
                "SELECT customs_duty_estimate, customs_duty_breakdown::text AS breakdown, "
                        + "customs_duty_usd_course, customs_duty_calculated_at FROM cars WHERE id = ?", carId);
    }

    // ── "Qiymət nədən ibarətdir" (2026-11-03): price includes customs → optional delivered price ──

    private CreateCarRequest customsIncluded(String price, PriceCurrency currency, String delivery, PriceCurrency deliveryCurrency) {
        CreateCarRequest r = request(true);
        r.setCustomsIncluded(Boolean.TRUE);
        r.setPrice(new BigDecimal(price));
        r.setPriceCurrency(currency);
        r.setBakuDeliveryPrice(delivery == null ? null : new BigDecimal(delivery));
        r.setBakuDeliveryPriceCurrency(deliveryCurrency);
        return r;
    }

    @Test
    void customsIncluded_keepsTheDeliveredPrice_andShippingIsAlwaysIncluded() {
        User user = activeDealer();
        // The source's Changan Oshan X5 Plus: 28 200 ₼ total, delivered 12 800 $ ≈ 21 760 ₼ → customs ≈ 6 440 ₼.
        CarResponse created = carService.createCar(
                customsIncluded("28200", PriceCurrency.AZN, "12800", PriceCurrency.USD), user.getId());

        assertEquals(Boolean.TRUE, created.getCustomsIncluded());
        assertEquals(0, new BigDecimal("12800").compareTo(created.getBakuDeliveryPrice()));
        assertEquals(PriceCurrency.USD, created.getBakuDeliveryPriceCurrency());
        assertEquals(Boolean.TRUE, created.getTransportIncluded());
    }

    @Test
    void customsIncluded_deliveredPriceEqualToThePrice_isAllowed_customsIsZero() {
        User user = activeDealer();
        // The source shows "Gömrük xərcləri ≈ 0 ₼" for such a listing (Range Rover 2020, 36 000 $ / 36 000 $).
        CarResponse created = carService.createCar(
                customsIncluded("36000", PriceCurrency.USD, "36000", PriceCurrency.USD), user.getId());

        assertEquals(0, new BigDecimal("36000").compareTo(created.getBakuDeliveryPrice()));
    }

    @Test
    void customsIncluded_deliveredPriceAboveThePrice_isRefused() {
        User user = activeDealer();
        // 20 000 $ ≈ 34 000 ₼ delivered vs a 30 000 ₼ total — customs would be negative.
        com.cars.common.ApiException ex = org.junit.jupiter.api.Assertions.assertThrows(com.cars.common.ApiException.class,
                () -> carService.createCar(customsIncluded("30000", PriceCurrency.AZN, "20000", PriceCurrency.USD), user.getId()));
        assertEquals(com.cars.common.ErrorCode.LISTING_ORDER_DELIVERY_ABOVE_PRICE, ex.getErrorCode());
    }

    @Test
    void customsIncluded_withoutDeliveredPrice_savesNone() {
        User user = activeDealer();
        CarResponse created = carService.createCar(
                customsIncluded("28200", PriceCurrency.AZN, null, null), user.getId());

        assertNull(created.getBakuDeliveryPrice());
        assertNull(created.getBakuDeliveryPriceCurrency());
    }

    @Test
    void customsNotIncluded_thePriceIsTheDeliveredPrice_soASentDeliveredPriceIsDropped() {
        User user = activeDealer();
        CreateCarRequest r = request(true);
        r.setBakuDeliveryPrice(new BigDecimal("12800"));
        r.setBakuDeliveryPriceCurrency(PriceCurrency.USD);
        r.setTransportIncluded(Boolean.FALSE); // an older client's checkbox — ignored now

        CarResponse created = carService.createCar(r, user.getId());

        assertEquals(Boolean.FALSE, created.getCustomsIncluded());
        assertNull(created.getBakuDeliveryPrice());
        assertEquals(Boolean.TRUE, created.getTransportIncluded());
    }

    @Test
    void inStockListing_carriesNoDeliveredPrice() {
        User user = activeDealer();
        CreateCarRequest r = request(false);
        r.setBakuDeliveryPrice(new BigDecimal("12800"));

        CarResponse created = carService.createCar(r, user.getId());

        assertNull(created.getBakuDeliveryPrice());
        assertNull(created.getTransportIncluded());
    }

    @Test
    void byOrderListing_getsServerComputedEstimateWithBreakdown() {
        User user = activeDealer();
        CarResponse created = carService.createCar(request(true), user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));

        assertTrue(recalculator.recalculate(created.getId()));

        Map<String, Object> row = row(created.getId());
        assertEquals(0, new BigDecimal("7478.80").compareTo((BigDecimal) row.get("customs_duty_estimate")));
        assertEquals(0, new BigDecimal("1.7").compareTo((BigDecimal) row.get("customs_duty_usd_course")));
        assertNotNull(row.get("customs_duty_calculated_at"));
        String breakdown = (String) row.get("breakdown");
        assertTrue(breakdown.contains("\"code\": \"32\"") || breakdown.contains("\"code\":\"32\""), breakdown);
        assertTrue(breakdown.contains("Aksiz"), breakdown);
    }

    @Test
    void recalculation_usesTheDealersOrigin_andAnOriginChangeInvalidatesAResult() {
        User user = activeDealer();
        CreateCarRequest req = request(true);
        req.setCustomsOrigin(CustomsOrigin.FREE_TRADE);
        CarResponse created = carService.createCar(req, user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("3398.8")));

        // createCar also schedules an async recalculation after commit, so count "at least once".
        assertTrue(recalculator.recalculate(created.getId()));
        verify(govClient, atLeastOnce()).calculate(anyString(), anyInt(), anyString(), any(), eq(CustomsOrigin.FREE_TRADE));

        // Legacy row without an origin is computed as OTHER (import duty applies).
        jdbcTemplate.update("UPDATE cars SET customs_origin = NULL WHERE id = ?", created.getId());
        assertTrue(recalculator.recalculate(created.getId()));
        verify(govClient, atLeastOnce()).calculate(anyString(), anyInt(), anyString(), any(), eq(CustomsOrigin.OTHER));
    }

    @Test
    void governmentDown_listingStillSaves_estimateStaysEmpty() {
        User user = activeDealer();
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.empty());

        CarResponse created = carService.createCar(request(true), user.getId());

        assertNotNull(created.getId());
        assertFalse(recalculator.recalculate(created.getId()));
        assertNull(row(created.getId()).get("customs_duty_estimate"));
    }

    @Test
    void inStockListing_neverGetsAnEstimate() {
        User user = activeDealer();
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));

        CarResponse created = carService.createCar(request(false), user.getId());

        assertFalse(recalculator.recalculate(created.getId()));
        assertNull(row(created.getId()).get("customs_duty_estimate"));
    }

    @Test
    void editingListing_dropsStaleEstimateUntilRecomputed() {
        User user = activeDealer();
        CarResponse created = carService.createCar(request(true), user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));
        recalculator.recalculate(created.getId());

        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.empty());
        CreateCarRequest edit = request(true);
        edit.setPrice(BigDecimal.valueOf(45000));
        carService.updateCar(created.getId(), edit, user.getId());

        assertNull(row(created.getId()).get("customs_duty_estimate"), "old figure must not survive a price change");

        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("9100.5")));
        assertTrue(recalculator.recalculate(created.getId()));
        assertEquals(0, new BigDecimal("9100.50").compareTo((BigDecimal) row(created.getId()).get("customs_duty_estimate")));
    }

    @Test
    void turningOffByOrder_clearsEstimate() {
        User user = activeDealer();
        CarResponse created = carService.createCar(request(true), user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));
        recalculator.recalculate(created.getId());

        carService.updateCar(created.getId(), request(false), user.getId());

        assertNull(row(created.getId()).get("customs_duty_estimate"));
        assertNull(row(created.getId()).get("breakdown"));
        assertFalse(recalculator.recalculate(created.getId()));
    }

    @Test
    void listingEditedDuringCalculation_staleResultDropped() {
        User user = activeDealer();
        CarResponse created = carService.createCar(request(true), user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenAnswer(inv -> {
            // Simulates a dealer saving a new price while the government call is in flight.
            jdbcTemplate.update("UPDATE cars SET price = price + 1000 WHERE id = ?", created.getId());
            return Optional.of(gov("7478.8"));
        });

        assertFalse(recalculator.recalculate(created.getId()));
        assertNull(row(created.getId()).get("customs_duty_estimate"));
    }

    @Test
    void recomputeQuery_findsMissingAndStale_skipsFreshAndInStock() {
        User user = activeDealer();
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.empty());
        Long missing = carService.createCar(request(true), user.getId()).getId();
        Long inStock = carService.createCar(request(false), user.getId()).getId();
        Long fresh = carService.createCar(request(true), user.getId()).getId();
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));
        recalculator.recalculate(fresh);
        // The real after-commit async run for `missing` could land after the stub switch above
        // and fill it in — pin its state so the assertion doesn't race that thread.
        jdbcTemplate.update("UPDATE cars SET customs_duty_estimate = NULL, customs_duty_calculated_at = NULL WHERE id = ?", missing);

        List<Long> neverChanged = carRepository.findByOrderIdsNeedingCustomsDuty(
                java.time.LocalDateTime.of(1970, 1, 1, 0, 0), 1000);
        assertTrue(neverChanged.contains(missing));
        assertFalse(neverChanged.contains(fresh));
        assertFalse(neverChanged.contains(inStock));

        List<Long> afterRateChange = carRepository.findByOrderIdsNeedingCustomsDuty(
                java.time.LocalDateTime.now().plusMinutes(1), 1000);
        assertTrue(afterRateChange.contains(fresh), "snapshot older than a rate change must be refreshed");

        jdbcTemplate.update("UPDATE cars SET status = 'SOLD' WHERE id = ?", missing);
        assertFalse(carRepository.findByOrderIdsNeedingCustomsDuty(
                java.time.LocalDateTime.of(1970, 1, 1, 0, 0), 1000).contains(missing));
    }

    @Test
    void apiResponseExposesSnapshot() {
        User user = activeDealer();
        CarResponse created = carService.createCar(request(true), user.getId());
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(gov("7478.8")));
        recalculator.recalculate(created.getId());

        // Still PENDING_REVIEW (moderation is mocked), so load it as its owner.
        CarResponse fetched = carService.getCarById(created.getId(), user);

        assertEquals(0, new BigDecimal("7478.8").compareTo(fetched.getCustomsDutyEstimate()));
        assertEquals(2, fetched.getCustomsDutyBreakdown().size());
        assertNotNull(fetched.getCustomsDutyCalculatedAt());
    }
}
