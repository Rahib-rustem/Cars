package com.cars.car;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Filter-combination coverage for CarSpecification against a real Postgres criteria query —
 * the search page's entire correctness rests on these predicates composing with AND, and on
 * PENDING_REVIEW/REJECTED/SOLD rows never leaking into the public ACTIVE-only default.
 * A small, fixed, tagged fixture set makes every assertion exact rather than count-based.
 */
@SpringBootTest
class CarSpecificationTest {

    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    // Tag in the description so cleanup can find exactly (and only) this test's rows,
    // regardless of what real/other-test data exists in the database.
    private static final String TAG = "spec-test-" + System.nanoTime();

    private Long petrolCheapActive;
    private Long dieselExpensiveActive;
    private Long petrolMidPending;
    private Long petrolMidSold;

    @BeforeEach
    void seed() {
        petrolCheapActive = save(car("Toyota", "Corolla", 2015, 8000, FuelType.GASOLINE,
                Transmission.MANUAL, 150000, CarStatus.ACTIVE));
        dieselExpensiveActive = save(car("BMW", "X5", 2022, 55000, FuelType.DIESEL,
                Transmission.AUTOMATIC, 20000, CarStatus.ACTIVE));
        petrolMidPending = save(car("Toyota", "Camry", 2019, 22000, FuelType.GASOLINE,
                Transmission.AUTOMATIC, 60000, CarStatus.PENDING_REVIEW));
        petrolMidSold = save(car("Toyota", "Camry", 2019, 22000, FuelType.GASOLINE,
                Transmission.AUTOMATIC, 60000, CarStatus.SOLD));
    }

    @AfterEach
    void cleanUp() {
        jdbcTemplate.update("DELETE FROM cars WHERE description = ?", TAG);
    }

    private Car car(String make, String model, int year, int price, FuelType fuel,
                     Transmission transmission, int mileage, CarStatus status) {
        return Car.builder()
                .make(make).model(model).year(year)
                .price(BigDecimal.valueOf(price)).mileage(mileage)
                .fuelType(fuel).transmission(transmission)
                .condition(CarCondition.USED)
                .color("Ağ")
                .description(TAG)
                .status(status)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build();
    }

    private Long save(Car car) {
        return carRepository.save(car).getId();
    }

    private Set<Long> search(Specification<Car> spec) {
        Page<Car> page = carRepository.findAll(spec.and(taggedOnly()), Pageable.unpaged());
        return page.getContent().stream().map(Car::getId).collect(Collectors.toSet());
    }

    /** Scope every assertion to this test's own fixture rows, ignoring whatever else exists. */
    private Specification<Car> taggedOnly() {
        return (root, query, cb) -> cb.equal(root.get("description"), TAG);
    }

    /**
     * All 33 CarSpecification.filter() params, named, defaulting to "no filter" — every test
     * builds one of these and overrides only the fields it cares about, so positional-argument
     * mistakes (a very real risk with a 33-arg method) aren't possible.
     */
    private static final class Filters {
        Long id;
        String make, model, bodyType, location, color, drivetrain, marketId, sellerType;
        Integer yearMin, yearMax, mileageMin, mileageMax, engineSizeMin, engineSizeMax,
                horsepowerMin, horsepowerMax, seats, doors;
        BigDecimal priceMin, priceMax;
        FuelType fuelType;
        Transmission transmission;
        CarCondition condition;
        Boolean availableByOrder, creditAvailable, barterPossible, hasHit, painted, forParts, vinVerified;
        List<List<String>> extras;
        CarStatus status;

        Specification<Car> build() {
            return CarSpecification.filter(
                    id,
                    make, model, yearMin, yearMax, priceMin, priceMax, mileageMin, mileageMax,
                    fuelType, transmission, condition, bodyType, location,
                    availableByOrder, creditAvailable, barterPossible, color, drivetrain,
                    engineSizeMin, engineSizeMax, horsepowerMin, horsepowerMax, seats,
                    marketId, sellerType, extras, hasHit, painted, forParts, vinVerified, doors,
                    status);
        }
    }

    // ─── Default visibility ─────────────────────────────────────────────────

    @Test
    void defaultStatus_onlyActiveListingsVisible() {
        Set<Long> result = search(new Filters().build());
        assertEquals(Set.of(petrolCheapActive, dieselExpensiveActive), result);
    }

    @Test
    void explicitStatus_pendingReview_onlyThatStatus() {
        Filters f = new Filters();
        f.status = CarStatus.PENDING_REVIEW;
        assertEquals(Set.of(petrolMidPending), search(f.build()));
    }

    @Test
    void soldListings_neverReturnedByDefault() {
        Set<Long> result = search(new Filters().build());
        assertTrue(!result.contains(petrolMidSold), "SOLD must not appear in the ACTIVE default");
    }

    // ─── Combined predicates (AND, not OR) ──────────────────────────────────

    @Test
    void fuelType_and_priceRange_combineWithAnd() {
        // Diesel exists (X5) and cheap-priced exists (Corolla), but no row is both.
        Filters f = new Filters();
        f.fuelType = FuelType.DIESEL;
        f.priceMin = BigDecimal.ZERO;
        f.priceMax = BigDecimal.valueOf(10000);
        assertTrue(search(f.build()).isEmpty(), "diesel AND cheap must match nothing");
    }

    @Test
    void priceRange_bothBounds_inclusive() {
        Filters f = new Filters();
        f.priceMin = BigDecimal.valueOf(8000);
        f.priceMax = BigDecimal.valueOf(8000);
        assertEquals(Set.of(petrolCheapActive), search(f.build()));
    }

    @Test
    void fuelType_matchesOnlyThatFuel() {
        Filters f = new Filters();
        f.fuelType = FuelType.DIESEL;
        assertEquals(Set.of(dieselExpensiveActive), search(f.build()));
    }

    // ─── Make/model substring matching ──────────────────────────────────────

    @Test
    void makeFilter_caseInsensitiveSubstring() {
        Filters f = new Filters();
        f.make = "toy";
        assertEquals(Set.of(petrolCheapActive), search(f.build()),
                "only the ACTIVE Toyota should match by default status");
    }

    // ─── Boolean flags: null = no filter, false = false-or-null, true = only true ──

    @Test
    void hasHit_false_matchesFalseAndNull() {
        Filters f = new Filters();
        f.hasHit = false;
        // All fixtures have hasHit=false explicitly, so all ACTIVE ones still match.
        assertEquals(Set.of(petrolCheapActive, dieselExpensiveActive), search(f.build()));
    }

    @Test
    void mileageRange_excludesOutOfBounds() {
        Filters f = new Filters();
        f.mileageMin = 0;
        f.mileageMax = 30000;
        assertEquals(Set.of(dieselExpensiveActive), search(f.build()), "only the 20k-mileage X5 fits ≤30k");
    }

    // ─── Exact ID lookup ─────────────────────────────────────────────────────

    @Test
    void idFilter_matchesOnlyThatListing() {
        Filters f = new Filters();
        f.id = petrolCheapActive;
        assertEquals(Set.of(petrolCheapActive), search(f.build()));
    }

    @Test
    void idFilter_combinesWithDefaultStatus_pendingIdReturnsNothing() {
        // The default status filter is ACTIVE only, so an id filter for a PENDING_REVIEW
        // listing must return empty rather than bypassing the status predicate.
        Filters f = new Filters();
        f.id = petrolMidPending;
        assertTrue(search(f.build()).isEmpty(), "id filter must still respect the default ACTIVE-only status");
    }

    @Test
    void extras_nameToken_matchesStoredName() {
        Car named = car("Ford", "Focus", 2018, 12000, FuelType.GASOLINE,
                Transmission.MANUAL, 80000, CarStatus.ACTIVE);
        named.setExtras("ABS,Kondisioner");
        Long namedId = save(named);

        Filters byName = new Filters();
        byName.extras = List.of(List.of("ABS"));
        assertTrue(search(byName.build()).contains(namedId));

        Filters byIdAlias = new Filters();
        byIdAlias.extras = List.of(List.of("5", "ABS"));
        assertTrue(search(byIdAlias.build()).contains(namedId));
    }

    @Test
    void extras_idToken_matchesStoredCode_withoutSubstringFalsePositive() {
        Car coded = car("Opel", "Astra", 2016, 9000, FuelType.GASOLINE,
                Transmission.MANUAL, 90000, CarStatus.ACTIVE);
        coded.setExtras("5,18");
        Long codedId = save(coded);
        Car other = car("Kia", "Rio", 2017, 10000, FuelType.GASOLINE,
                Transmission.MANUAL, 70000, CarStatus.ACTIVE);
        other.setExtras("15,11");
        Long otherId = save(other);

        Filters byId = new Filters();
        byId.extras = List.of(List.of("5"));
        Set<Long> result = search(byId.build());
        assertTrue(result.contains(codedId));
        assertTrue(!result.contains(otherId), "LIKE %5% must not match extra id 15");
    }
}
