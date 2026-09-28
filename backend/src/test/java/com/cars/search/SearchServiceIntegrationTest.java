package com.cars.search;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Real-database coverage for the pg_trgm-backed smart search (V93 migration) — trigram
 * similarity can't be meaningfully mocked, so this runs against the same Testcontainers
 * Postgres every other *IntegrationTest in this module uses.
 */
@SpringBootTest(properties = "app.product.order-listings-enabled=false")
class SearchServiceIntegrationTest {

    @Autowired private SearchService searchService;
    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private Long sellerId;

    @AfterEach
    void cleanUp() {
        if (sellerId == null) return;
        jdbcTemplate.update("DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", sellerId);
        jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", sellerId);
        jdbcTemplate.update("DELETE FROM users WHERE id = ?", sellerId);
        sellerId = null;
    }

    private User newSeller() {
        User user = userRepository.save(User.builder()
                .email("searchtest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Search")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        sellerId = user.getId();
        return user;
    }

    private CarResponse activeListing(User seller, String make, String model) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake(make);
        request.setModel(model);
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Search Tester");
        request.setContactPhone("+994511234567");
        CarResponse created = carService.createCar(request, seller.getId());
        carService.updateStatus(created.getId(), CarStatus.ACTIVE);
        return created;
    }

    @Test
    void suggest_exactMakeQuery_returnsRealCountFromActiveListings() {
        User seller = newSeller();
        activeListing(seller, "Buick", "Encore");
        activeListing(seller, "Buick", "Enclave");

        List<SearchSuggestion> results = searchService.suggest("Buick");

        SearchSuggestion makeHit = results.stream()
                .filter(s -> s.modelName() == null && "Buick".equals(s.makeName()))
                .findFirst().orElseThrow();
        assertEquals(2, makeHit.count());
        assertEquals("/elanlar/marka/buick", makeHit.path());
    }

    @Test
    void suggest_misspelledMake_stillMatchesViaTrigramSimilarity() {
        User seller = newSeller();
        activeListing(seller, "Buick", "Encore");

        // Genuine typo, not a substring/prefix of "Buick" — only trigram similarity finds it.
        List<SearchSuggestion> results = searchService.suggest("byuick");

        assertTrue(
                results.stream().anyMatch(s -> "Buick".equals(s.makeName())),
                "expected a fuzzy match for the misspelled query, got: " + results
        );
    }

    @Test
    void suggest_modelQuery_returnsMakeModelCombo() {
        User seller = newSeller();
        activeListing(seller, "Buick", "Encore");

        List<SearchSuggestion> results = searchService.suggest("Encore");

        SearchSuggestion modelHit = results.stream()
                .filter(s -> "Encore".equals(s.modelName()))
                .findFirst().orElseThrow();
        assertEquals("Buick", modelHit.makeName());
        assertEquals("/elanlar/marka/buick/encore", modelHit.path());
        assertEquals(1, modelHit.count());
    }

    @Test
    void suggest_tooShortQuery_returnsEmpty() {
        assertEquals(List.of(), searchService.suggest("b"));
        assertEquals(List.of(), searchService.suggest(""));
        assertEquals(List.of(), searchService.suggest("  "));
    }

    @Test
    void suggest_nonActiveListing_excluded() {
        User seller = newSeller();
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Buick");
        request.setModel("Regal");
        request.setYear(2020);
        request.setPrice(BigDecimal.valueOf(25000));
        request.setMileage(50000);
        request.setColor("Qara");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Search Tester");
        request.setContactPhone("+994511234567");
        carService.createCar(request, seller.getId()); // stays PENDING_REVIEW — never activated

        List<SearchSuggestion> results = searchService.suggest("Buick");

        assertTrue(results.isEmpty(), "a pending (non-active) listing must not surface in search");
    }
}
