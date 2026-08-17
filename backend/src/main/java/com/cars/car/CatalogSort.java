package com.cars.car;

import org.springframework.data.domain.Sort;

/**
 * "Newest" must mean "most recently active" — a listing pushed to the top via
 * {@link CarService#bumpListing} has to actually outrank newer never-bumped listings
 * wherever buyers browse, not just record a timestamp nothing reads. Shared by every
 * buyer-facing listing query (web catalog search, web dealer storefront grid, mobile
 * catalog search, mobile dealer storefront grid) so they can't drift apart the way web's
 * catalog search once did.
 */
public final class CatalogSort {

    private CatalogSort() {}

    // Sorts by Car#effectiveRecency (a SQL-computed COALESCE(bumped_at, created_at)), not
    // bumpedAt directly. Two independent reasons neither of the "obvious" approaches works:
    // (1) PostgreSQL's default NULL ordering for DESC is NULLS FIRST — the opposite of what
    //     "newest" needs, since almost every listing has a null bumpedAt; bumping a listing
    //     would sink it to the bottom instead of pushing it to the top.
    // (2) Sort.Order#nullsLast() would fix that in a plain JPQL/native query, but every
    //     buyer-facing listing query here goes through a Specification (Criteria API), and
    //     Hibernate's Criteria implementation throws "Applying Null Precedence using Criteria
    //     Queries is not yet supported" — there is no null-precedence escape hatch available
    //     on this query path at all.
    // COALESCE-ing the never-bumped case onto createdAt in SQL sidesteps both: there's no
    // null left in the sorted column to mis-order in the first place.
    public static final Sort NEWEST = Sort.by(Sort.Order.desc("effectiveRecency"));

    private static final Sort PLAIN_CREATED_AT_DESC = Sort.by(Sort.Direction.DESC, "createdAt");

    /** Substitutes in {@link #NEWEST} wherever a caller asks for plain createdAt-desc
     * (explicitly or as the unsorted/default case) — every other sort (price, year,
     * mileage) passes through untouched. */
    public static Sort withBumpPriority(Sort sort) {
        return sort.isUnsorted() || sort.equals(PLAIN_CREATED_AT_DESC) ? NEWEST : sort;
    }
}
