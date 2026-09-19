package com.cars.car;

import org.springframework.data.domain.Sort;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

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

    /** Canonical sort menu for buyer-facing catalog search — same options, same order,
     * on both web ({@link com.cars.car.CarController}) and mobile
     * ({@link com.cars.mobile.MobileCatalogController}) so their sort dropdowns can't
     * drift apart, and neither endpoint accepts an arbitrary/unindexed sort field. */
    public static final Map<String, Sort> OPTIONS;
    static {
        Map<String, Sort> options = new LinkedHashMap<>();
        options.put("createdAt,desc", NEWEST);
        options.put("price,asc", Sort.by(Sort.Order.asc("price")));
        options.put("price,desc", Sort.by(Sort.Order.desc("price")));
        options.put("year,desc", Sort.by(Sort.Order.desc("year")));
        options.put("mileage,asc", Sort.by(Sort.Order.asc("mileage")));
        // LinkedHashMap wrapped (not Map.copyOf) — insertion order must survive, since
        // clients build their sort dropdown's option order off this map's key order.
        OPTIONS = Collections.unmodifiableMap(options);
    }

    public static final String DEFAULT_SORT_KEY = "createdAt,desc";

    /** Resolves a client-supplied sort key against the whitelist; anything unrecognized
     * (including null) falls back to the default (bump-aware newest-first). */
    public static Sort resolve(String key) {
        return OPTIONS.getOrDefault(key, OPTIONS.get(DEFAULT_SORT_KEY));
    }
}
