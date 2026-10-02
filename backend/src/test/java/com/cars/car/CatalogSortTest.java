package com.cars.car;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CatalogSortTest {

    @Test
    void unsortedSubstitutesTheBumpAwareNewestOrder() {
        assertEquals(CatalogSort.NEWEST, CatalogSort.withBumpPriority(Sort.unsorted()));
    }

    @Test
    void plainCreatedAtDescSubstitutesTheBumpAwareNewestOrder() {
        Sort plain = Sort.by(Sort.Direction.DESC, "createdAt");

        assertEquals(CatalogSort.NEWEST, CatalogSort.withBumpPriority(plain));
    }

    @Test
    void newestOrdersByTheComputedEffectiveRecencyColumn_notBumpedAtDirectly() {
        // Sorting by bumpedAt directly (even with two Sort.Order entries) is exactly the
        // shape that broke: Hibernate's Criteria API can't express NULLS LAST for it, and
        // the DB default (NULLS FIRST for DESC) sinks every actually-bumped listing to the
        // bottom. effectiveRecency is a SQL-computed COALESCE(bumped_at, created_at) — see
        // Car#effectiveRecency — so there's no null left to mis-order.
        var orders = CatalogSort.NEWEST.toList();

        assertEquals(1, orders.size());
        assertEquals("effectiveRecency", orders.get(0).getProperty());
        assertEquals(Sort.Direction.DESC, orders.get(0).getDirection());
        assertEquals(Sort.NullHandling.NATIVE, orders.get(0).getNullHandling(),
                "must not rely on nullsFirst()/nullsLast() — Hibernate's Criteria API "
                        + "(what every Specification-based query here goes through) doesn't "
                        + "support null precedence hints at all");
    }

    @Test
    void priceSortPassesThroughUnchanged() {
        Sort price = Sort.by(Sort.Direction.ASC, "price");

        assertEquals(price, CatalogSort.withBumpPriority(price));
    }

    @Test
    void yearSortPassesThroughUnchanged() {
        Sort year = Sort.by(Sort.Direction.DESC, "year");

        assertEquals(year, CatalogSort.withBumpPriority(year));
    }

    @Test
    void createdAtAscendingIsADifferentMeaningAndPassesThroughUnchanged() {
        Sort oldestFirst = Sort.by(Sort.Direction.ASC, "createdAt");

        assertEquals(oldestFirst, CatalogSort.withBumpPriority(oldestFirst));
    }

    @Test
    void resolve_createdAtDescKey_returnsBumpAwareNewest() {
        assertEquals(CatalogSort.NEWEST, CatalogSort.resolve("createdAt,desc"));
    }

    @Test
    void resolve_priceAscKey_returnsPriceAscending() {
        assertEquals(Sort.by(Sort.Order.asc("price")), CatalogSort.resolve("price,asc"));
    }

    @Test
    void resolve_priceDescKey_returnsPriceDescending() {
        assertEquals(Sort.by(Sort.Order.desc("price")), CatalogSort.resolve("price,desc"));
    }

    @Test
    void resolve_yearDescKey_returnsYearDescending() {
        assertEquals(Sort.by(Sort.Order.desc("year")), CatalogSort.resolve("year,desc"));
    }

    @Test
    void resolve_mileageAscKey_returnsMileageAscending() {
        assertEquals(Sort.by(Sort.Order.asc("mileage")), CatalogSort.resolve("mileage,asc"));
    }

    @Test
    void resolve_unknownOrNullKey_fallsBackToDefault() {
        assertEquals(CatalogSort.NEWEST, CatalogSort.resolve("vin,asc"));
        assertEquals(CatalogSort.NEWEST, CatalogSort.resolve(null));
    }

    @Test
    void options_iterationOrderMatchesTheIntendedDropdownOrder() {
        List<String> keys = new ArrayList<>(CatalogSort.OPTIONS.keySet());

        assertEquals(
                List.of("createdAt,desc", "price,asc", "price,desc", "year,desc", "mileage,asc"),
                keys
        );
    }
}
