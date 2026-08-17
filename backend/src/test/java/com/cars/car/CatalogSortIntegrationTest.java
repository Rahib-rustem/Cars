package com.cars.car;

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
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Proves CatalogSort#NEWEST actually reorders real query results against a live Postgres —
 * a plain unit test on the Sort object can't catch this class of bug. PostgreSQL's default
 * NULL ordering for a DESC column is NULLS FIRST, the opposite of what "newest" needs: left
 * without an explicit nullsLast(), every never-bumped listing (the overwhelming majority)
 * would rank ahead of every actually-bumped one, and bumping a listing would visibly sink
 * it to the bottom of the results instead of pushing it to the top — exactly the regression
 * live testing caught after the first (nulls-unaware) version of this fix shipped.
 */
@SpringBootTest
class CatalogSortIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    // Otherwise its async rule-check auto-rejects these photo-less test listings behind the
    // test's back, nondeterministically flipping them out of ACTIVE — see
    // CarServiceIntegrationTest's own class-level note on the same gotcha.
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdCarIds = new ArrayList<>();
    private final String location = "CatalogSortTestLoc-" + System.nanoTime();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdCarIds.clear();
        createdUserIds.clear();
    }

    private User newSeller() {
        User user = userRepository.save(User.builder()
                .email("catalogsorttest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Sort")
                .lastName("Tester")
                .phone("+99452" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Long createActiveCar(User seller, int yearOffset) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2010 + yearOffset);
        request.setPrice(BigDecimal.valueOf(20000 + yearOffset));
        request.setMileage(10000 + yearOffset);
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation(location);
        request.setContactName("Sort Tester");
        request.setContactPhone("+994511234567");
        Long id = carService.createCar(request, seller.getId()).getId();
        createdCarIds.add(id);
        carService.updateStatus(id, CarStatus.ACTIVE);
        return id;
    }

    private void setBumpedAt(Long carId, LocalDateTime value) {
        jdbcTemplate.update("UPDATE cars SET bumped_at = ? WHERE id = ?", value, carId);
    }

    private void setCreatedAt(Long carId, LocalDateTime value) {
        jdbcTemplate.update("UPDATE cars SET created_at = ? WHERE id = ?", value, carId);
    }

    @Test
    void newestOrder_ranksAnOldListingJustBumped_aboveARecentlyCreatedNeverBumpedOne() {
        User seller = newSeller();
        // The real-world case bump exists for: an old listing, bumped moments ago, must
        // outrank a listing that happens to have been created more recently but never bumped
        // — not just "any bumped beats any unbumped regardless of when".
        Long oldButJustBumped = createActiveCar(seller, 1);
        setCreatedAt(oldButJustBumped, LocalDateTime.now().minusDays(10));
        Long recentNeverBumped = createActiveCar(seller, 2);
        // Bumped strictly after recentNeverBumped's own createdAt is stamped, so "just bumped"
        // is unambiguously the latest event of the two — otherwise the two calls can land
        // within the same clock tick and the assertion below would be timing-dependent noise
        // rather than a real test of the sort.
        setBumpedAt(oldButJustBumped, LocalDateTime.now().plusSeconds(1));

        List<Long> order = filteredByLocation(CatalogSort.NEWEST);

        assertEquals(List.of(oldButJustBumped, recentNeverBumped), order,
                "the just-bumped listing must rank first even though it's the older of the "
                        + "two, and the never-bumped (NULL bumpedAt) listing must rank last, "
                        + "not the other way around");
    }

    @Test
    void newestOrder_ranksTheMostRecentlyBumpedListingFirst_amongSeveralBumpedOnes() {
        User seller = newSeller();
        Long bumpedLongAgo = createActiveCar(seller, 3);
        Long bumpedJustNow = createActiveCar(seller, 4);
        setBumpedAt(bumpedLongAgo, LocalDateTime.now().minusDays(2));
        setBumpedAt(bumpedJustNow, LocalDateTime.now());

        List<Long> order = filteredByLocation(CatalogSort.NEWEST);

        assertEquals(List.of(bumpedJustNow, bumpedLongAgo), order);
    }

    /** Every getCars() filter left null except `location`, which scopes the query to exactly
     * this test's own cars — named positionally, spelled out one per line, specifically so a
     * `location` placed at the wrong one of the method's 32 filter params fails loudly instead
     * of silently filtering by the wrong field. */
    private List<Long> filteredByLocation(org.springframework.data.domain.Sort sort) {
        Long id = null;
        String make = null;
        String model = null;
        Integer yearMin = null;
        Integer yearMax = null;
        BigDecimal priceMin = null;
        BigDecimal priceMax = null;
        Integer mileageMin = null;
        Integer mileageMax = null;
        FuelType fuelType = null;
        Transmission transmission = null;
        CarCondition condition = null;
        String bodyType = null;
        Boolean availableByOrder = null;
        Boolean creditAvailable = null;
        Boolean barterPossible = null;
        String color = null;
        String drivetrain = null;
        Integer engineSizeMin = null;
        Integer engineSizeMax = null;
        Integer horsepowerMin = null;
        Integer horsepowerMax = null;
        Integer seats = null;
        String marketId = null;
        String sellerType = null;
        List<String> extras = null;
        Boolean hasHit = null;
        Boolean painted = null;
        Boolean forParts = null;
        Boolean vinVerified = null;
        Integer doors = null;

        return carService.getCars(
                        id, make, model, yearMin, yearMax, priceMin, priceMax,
                        mileageMin, mileageMax,
                        fuelType, transmission, condition, bodyType, location,
                        availableByOrder, creditAvailable, barterPossible,
                        color, drivetrain, engineSizeMin, engineSizeMax,
                        horsepowerMin, horsepowerMax, seats, marketId, sellerType, extras,
                        hasHit, painted, forParts, vinVerified, doors,
                        PageRequest.of(0, 10, sort)
                ).getContent().stream().map(CarResponse::getId).toList();
    }
}
