package com.cars.car;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface CarRepository extends JpaRepository<Car, Long>, JpaSpecificationExecutor<Car> {

    Page<Car> findByDealerIdAndStatus(Long dealerId, CarStatus status, Pageable pageable);

    Page<Car> findByDealerId(Long dealerId, Pageable pageable);

    Page<Car> findByOwnerId(Long ownerId, Pageable pageable);

    Page<Car> findByOwnerIdAndStatus(Long ownerId, CarStatus status, Pageable pageable);

    long countByOwnerId(Long ownerId);

    long countByOwnerIdAndStatus(Long ownerId, CarStatus status);

    Page<Car> findByStatus(CarStatus status, Pageable pageable);

    Optional<Car> findBySlug(String slug);

    Optional<Car> findByMobileSubmissionUserIdAndMobileSubmissionKey(
            Long userId,
            String submissionKey
    );

    boolean existsBySlug(String slug);

    /**
     * Live by-order listings whose customs snapshot is missing (government was down at save
     * time) or predates the last detected government rate change. Oldest ids first so a
     * backlog drains in order across runs.
     */
    @Query(value = """
            SELECT id FROM cars
            WHERE available_by_order = TRUE
              AND status IN ('ACTIVE', 'PENDING_REVIEW')
              AND (customs_duty_calculated_at IS NULL OR customs_duty_calculated_at < :staleBefore)
            ORDER BY id
            LIMIT :limit
            """, nativeQuery = true)
    List<Long> findByOrderIdsNeedingCustomsDuty(@Param("staleBefore") java.time.LocalDateTime staleBefore,
                                                @Param("limit") int limit);

    @Modifying
    @Query("UPDATE Car c SET c.viewCount = c.viewCount + 1 WHERE c.id = :id")
    void incrementViewCount(@Param("id") Long id);

    long countByDealerId(Long dealerId);

    long countByStatus(CarStatus status);

    // For admin moderation queue
    Page<Car> findByStatusOrderByCreatedAtAsc(CarStatus status, Pageable pageable);

    // For dealer limits — active listing count
    long countByDealerIdAndStatus(Long dealerId, CarStatus status);

    /** Same count for a page of salons at once: rows of [dealerId, count]. */
    @Query("SELECT c.dealer.id, COUNT(c) FROM Car c WHERE c.dealer.id IN :dealerIds AND c.status = :status GROUP BY c.dealer.id")
    List<Object[]> countByDealerIdsAndStatus(@Param("dealerIds") java.util.Collection<Long> dealerIds,
                                             @Param("status") CarStatus status);

    /** After dealer activation — stamp Salon on in-stock listings only (never by-order). */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Car c SET c.hasShowroom = true
            WHERE c.dealer.id = :dealerId
              AND c.hasShowroom = false
              AND (c.availableByOrder IS NULL OR c.availableByOrder = false)
            """)
    int markShowroomForDealer(@Param("dealerId") Long dealerId);

    /** After Salon deactivation — remove showroom flag from listings. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Car c SET c.hasShowroom = false WHERE c.dealer.id = :dealerId AND c.hasShowroom = true")
    int clearShowroomForDealer(@Param("dealerId") Long dealerId);

    /**
     * After official dealer activation or a grant change — mark in-stock listings as official,
     * but only those whose make has an ACTIVE official grant (the makes named in the business
     * application, or added by an admin). Before 2026-11-14 every in-stock make got Rəsmi.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Car c SET c.isOfficial = true
            WHERE c.dealer.id = :dealerId
              AND c.isOfficial = false
              AND (c.availableByOrder IS NULL OR c.availableByOrder = false)
              AND EXISTS (SELECT 1 FROM DealerBrandAuthorization a
                          WHERE a.dealer.id = :dealerId
                            AND LOWER(a.make) = LOWER(c.make)
                            AND a.authorizationType = com.cars.dealer.DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE
                            AND a.status = com.cars.dealer.DealerBrandAuthorizationStatus.ACTIVE)
            """)
    int markOfficialForDealer(@Param("dealerId") Long dealerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Car c SET c.isOfficial = false WHERE c.dealer.id = :dealerId AND c.isOfficial = true")
    int clearOfficialForDealer(@Param("dealerId") Long dealerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Car c SET c.isOfficial = false
            WHERE c.dealer.id = :dealerId
              AND LOWER(c.make) = LOWER(:make)
              AND c.isOfficial = true
            """)
    int clearOfficialForDealerAndMake(@Param("dealerId") Long dealerId, @Param("make") String make);

    @Query("SELECT COALESCE(SUM(c.viewCount), 0) FROM Car c WHERE c.dealer.id = :dealerId")
    long sumViewCountByDealerId(@Param("dealerId") Long dealerId);

    // For dealer limits — listings created today
    @Query(value = """
            SELECT COUNT(*) FROM cars
            WHERE dealer_id = :dealerId
              AND created_at >= CURRENT_DATE
              AND created_at < CURRENT_DATE + INTERVAL '1 day'
            """, nativeQuery = true)
    long countCreatedTodayByDealer(@Param("dealerId") Long dealerId);

    /** Pending listings for a seller (private owner or dealer account). */
    @Query("""
            SELECT COUNT(c) FROM Car c
            LEFT JOIN c.dealer d
            WHERE (c.owner.id = :userId OR d.user.id = :userId)
              AND c.status = com.cars.car.CarStatus.PENDING_REVIEW
            """)
    long countPendingBySellerUserId(@Param("userId") Long userId);

    @Query("""
            SELECT COUNT(c) FROM Car c
            LEFT JOIN c.dealer d
            WHERE (c.owner.id = :userId OR d.user.id = :userId)
              AND c.status = com.cars.car.CarStatus.ACTIVE
            """)
    long countActiveBySellerUserId(@Param("userId") Long userId);

    @Query("""
            SELECT COUNT(c) FROM Car c
            LEFT JOIN c.dealer d
            WHERE c.owner.id = :userId OR d.user.id = :userId
            """)
    long countBySellerUserId(@Param("userId") Long userId);

    /** Active or pending listings block self-service account deletion. */
    @Query("""
            SELECT COUNT(c) FROM Car c
            LEFT JOIN c.dealer d
            WHERE (c.owner.id = :userId OR d.user.id = :userId)
              AND c.status IN (com.cars.car.CarStatus.ACTIVE, com.cars.car.CarStatus.PENDING_REVIEW)
            """)
    long countActiveOrPendingBySellerUserId(@Param("userId") Long userId);

    @Query("""
            SELECT c.id FROM Car c
            LEFT JOIN c.dealer d
            WHERE c.owner.id = :userId OR d.user.id = :userId
            """)
    List<Long> findAllIdsBySellerUserId(@Param("userId") Long userId);

    /**
     * Near-duplicate fingerprint: same make/model/year and mileage within ±5% (min 500 km).
     * Only live/queued listings — REJECTED is excluded so honest users can re-submit after fixes.
     */
    @Query(value = """
            SELECT COUNT(*)
            FROM cars c
            LEFT JOIN dealers d ON c.dealer_id = d.id
            WHERE (c.owner_id = :userId OR d.user_id = :userId)
              AND LOWER(c.make) = LOWER(:make)
              AND LOWER(c.model) = LOWER(:model)
              AND c.year = :year
              AND (
                    :mileage IS NULL
                    OR c.mileage IS NULL
                    OR ABS(c.mileage - :mileage) <= GREATEST(500, CAST(ROUND(c.mileage * 0.05) AS INTEGER))
                  )
              AND c.status IN ('ACTIVE', 'PENDING_REVIEW')
            """, nativeQuery = true)
    long countNearDuplicatesForSeller(
            @Param("userId") Long userId,
            @Param("make") String make,
            @Param("model") String model,
            @Param("year") int year,
            @Param("mileage") Integer mileage
    );

    @Query(value = """
            SELECT COUNT(*)
            FROM cars c
            LEFT JOIN dealers d ON c.dealer_id = d.id
            WHERE (c.owner_id = :userId OR d.user_id = :userId)
              AND UPPER(TRIM(c.vin)) = UPPER(TRIM(:vin))
              AND c.vin IS NOT NULL
              AND TRIM(c.vin) <> ''
              AND c.status IN ('ACTIVE', 'PENDING_REVIEW')
            """, nativeQuery = true)
    long countDuplicateVinForSeller(
            @Param("userId") Long userId,
            @Param("vin") String vin
    );

    // For AI price badge computation — median price in same bucket
    @Query(value = """
            SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY price)
            FROM cars
            WHERE LOWER(make) = LOWER(:make)
              AND LOWER(model) = LOWER(:model)
              AND ABS(year - :year) <= 1
              AND condition = :condition
              AND price_currency = :currency
              AND (:location IS NULL OR LOWER(COALESCE(location, '')) = LOWER(:location))
              AND status = 'ACTIVE'
              AND (:excludeId IS NULL OR id != :excludeId)
            """, nativeQuery = true)
    Optional<BigDecimal> findMedianPrice(
            @Param("make") String make,
            @Param("model") String model,
            @Param("year") int year,
            @Param("condition") String condition,
            @Param("currency") String currency,
            @Param("location") String location,
            @Param("excludeId") Long excludeId
    );

    @Query(value = """
            SELECT COUNT(*)
            FROM cars
            WHERE LOWER(make) = LOWER(:make)
              AND LOWER(model) = LOWER(:model)
              AND ABS(year - :year) <= 1
              AND condition = :condition
              AND price_currency = :currency
              AND (:location IS NULL OR LOWER(COALESCE(location, '')) = LOWER(:location))
              AND status = 'ACTIVE'
              AND (:excludeId IS NULL OR id != :excludeId)
            """, nativeQuery = true)
    long countPriceComparables(
            @Param("make") String make,
            @Param("model") String model,
            @Param("year") int year,
            @Param("condition") String condition,
            @Param("currency") String currency,
            @Param("location") String location,
            @Param("excludeId") Long excludeId
    );

    // For price badge nightly job — all active cars needing recomputation
    @Query("SELECT c FROM Car c WHERE c.status = 'ACTIVE' AND (c.priceBadgeUpdatedAt IS NULL OR c.priceBadgeUpdatedAt < :cutoff)")
    List<Car> findCarsNeedingPriceBadgeUpdate(@Param("cutoff") java.time.LocalDateTime cutoff);

    // Statistics
    @Query(value = """
            SELECT DATE_TRUNC('month', created_at) AS month, COUNT(*) AS count
            FROM cars
            WHERE created_at >= NOW() - INTERVAL '1 month' * :months
            GROUP BY DATE_TRUNC('month', created_at)
            ORDER BY month
            """, nativeQuery = true)
    List<Object[]> findMonthlyListingCounts(@Param("months") int months);

    @Query(value = "SELECT fuel_type, COUNT(*) FROM cars WHERE status = 'ACTIVE' GROUP BY fuel_type", nativeQuery = true)
    List<Object[]> findFuelTypeDistribution();

    // Top listings by views or inquiries
    @Query("SELECT c FROM Car c WHERE c.status = 'ACTIVE' ORDER BY c.viewCount DESC")
    Page<Car> findTopByViews(Pageable pageable);

    // SEO sitemap: slug, lastModified, primary (or first) image URL
    @Query(value = """
            SELECT c.slug,
                   COALESCE(c.updated_at, c.created_at),
                   (
                     SELECT m.url
                     FROM car_media m
                     WHERE m.car_id = c.id
                       AND m.media_type = 'IMAGE'
                     ORDER BY m.is_primary DESC, m.display_order ASC, m.id ASC
                     LIMIT 1
                   )
            FROM cars c
            WHERE c.status = 'ACTIVE'
              AND c.slug IS NOT NULL
              AND (c.available_by_order IS NULL OR c.available_by_order = false)
            """, nativeQuery = true)
    List<Object[]> findSitemapEntriesExcludingOrder();

    /**
     * Makes in a dealer's public storefront with their live-listing counts, most stocked first.
     * Rows: [make, count]. {@code includeOrder=false} hides by-order listings like the storefront does.
     */
    @Query(value = """
            SELECT c.make, COUNT(*) AS cnt
            FROM cars c
            WHERE c.dealer_id = :dealerId
              AND c.status = 'ACTIVE'
              AND (:includeOrder OR c.available_by_order IS NULL OR c.available_by_order = false)
            GROUP BY c.make
            ORDER BY cnt DESC, c.make ASC
            """, nativeQuery = true)
    List<Object[]> countActiveMakesForDealer(@Param("dealerId") Long dealerId,
                                             @Param("includeOrder") boolean includeOrder);

    /**
     * Sitemap rows for live salons: one row per (salon, make) with at least one live listing.
     * Rows: [dealerSlug, make, lastModified].
     */
    @Query(value = """
            SELECT d.slug, c.make, MAX(COALESCE(c.updated_at, c.created_at))
            FROM dealers d
            JOIN cars c ON c.dealer_id = d.id
            WHERE d.salon_status = 'ACTIVE'
              AND d.slug IS NOT NULL
              AND c.status = 'ACTIVE'
              AND (:includeOrder OR c.available_by_order IS NULL OR c.available_by_order = false)
            GROUP BY d.slug, c.make
            """, nativeQuery = true)
    List<Object[]> findSalonSitemapRows(@Param("includeOrder") boolean includeOrder);

    @Query(value = """
            SELECT c.slug,
                   COALESCE(c.updated_at, c.created_at),
                   (
                     SELECT m.url
                     FROM car_media m
                     WHERE m.car_id = c.id
                       AND m.media_type = 'IMAGE'
                     ORDER BY m.is_primary DESC, m.display_order ASC, m.id ASC
                     LIMIT 1
                   )
            FROM cars c
            WHERE c.status = 'ACTIVE'
              AND c.slug IS NOT NULL
            """, nativeQuery = true)
    List<Object[]> findSitemapEntries();

    /** make, count, lastModified */
    @Query("""
            SELECT c.make, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status AND c.make IS NOT NULL AND TRIM(c.make) <> ''
            GROUP BY c.make
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> findMakeLandingStats(@Param("status") CarStatus status);

    /** make, model, count, lastModified */
    @Query("""
            SELECT c.make, c.model, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.make IS NOT NULL AND TRIM(c.make) <> ''
              AND c.model IS NOT NULL AND TRIM(c.model) <> ''
            GROUP BY c.make, c.model
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> findModelLandingStats(@Param("status") CarStatus status);

    /**
     * Distinct stored make strings — used to resolve a hub slug back to its make
     * without running the full landing aggregation.
     */
    @Query("""
            SELECT DISTINCT c.make FROM Car c
            WHERE c.status = :status AND c.make IS NOT NULL AND TRIM(c.make) <> ''
            """)
    List<String> findDistinctMakes(@Param("status") CarStatus status);

    /** model, count, lastModified — scoped to one make for the make → model hub mesh */
    @Query("""
            SELECT c.model, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.make = :make
              AND c.model IS NOT NULL AND TRIM(c.model) <> ''
            GROUP BY c.model
            ORDER BY COUNT(c) DESC, c.model ASC
            """)
    List<Object[]> findModelLandingStatsByMake(@Param("make") String make, @Param("status") CarStatus status);

    /** location, count, lastModified */
    @Query("""
            SELECT c.location, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status AND c.location IS NOT NULL AND TRIM(c.location) <> ''
            GROUP BY c.location
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> findCityLandingStats(@Param("status") CarStatus status);

    /** make, model, year, count, lastModified — every make/model/year combo, for the sitemap. */
    @Query("""
            SELECT c.make, c.model, c.year, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.make IS NOT NULL AND TRIM(c.make) <> ''
              AND c.model IS NOT NULL AND TRIM(c.model) <> ''
              AND c.year IS NOT NULL
            GROUP BY c.make, c.model, c.year
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> findYearLandingStats(@Param("status") CarStatus status);

    /** year, count, lastModified — scoped to one make + model for the model → year hub mesh. */
    @Query("""
            SELECT c.year, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.make = :make
              AND c.model = :model
              AND c.year IS NOT NULL
            GROUP BY c.year
            ORDER BY c.year DESC
            """)
    List<Object[]> findYearLandingStatsByMakeAndModel(
            @Param("make") String make, @Param("model") String model, @Param("status") CarStatus status);

    /** model, count, lastModified — scoped to one location + make, for resolving a single
     * city × make × model hub (the "Chevrolet Equinox Bakıda" long-tail page). */
    @Query("""
            SELECT c.model, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.location = :location
              AND c.make = :make
              AND c.model IS NOT NULL AND TRIM(c.model) <> ''
            GROUP BY c.model
            ORDER BY COUNT(c) DESC, c.model ASC
            """)
    List<Object[]> findModelLandingStatsByLocationAndMake(
            @Param("location") String location, @Param("make") String make, @Param("status") CarStatus status);

    /** location, make, model, count, lastModified — every city/make/model combo, for the sitemap. */
    @Query("""
            SELECT c.location, c.make, c.model, COUNT(c), MAX(COALESCE(c.updatedAt, c.createdAt))
            FROM Car c
            WHERE c.status = :status
              AND c.location IS NOT NULL AND TRIM(c.location) <> ''
              AND c.make IS NOT NULL AND TRIM(c.make) <> ''
              AND c.model IS NOT NULL AND TRIM(c.model) <> ''
            GROUP BY c.location, c.make, c.model
            ORDER BY COUNT(c) DESC
            """)
    List<Object[]> findCityModelLandingStats(@Param("status") CarStatus status);

    /** Slugs {@link #expireStaleActiveListings} is about to expire — so their pages can be
     * revalidated and search engines told (same condition). */
    @Query("""
            SELECT c.slug FROM Car c
            WHERE c.status = com.cars.car.CarStatus.ACTIVE
              AND COALESCE(c.bumpedAt, c.createdAt) < :cutoff
              AND c.slug IS NOT NULL
            """)
    java.util.List<String> findSlugsToExpire(@Param("cutoff") java.time.LocalDateTime cutoff);

    /** Bulk-expires ACTIVE listings whose effective recency (last bump, or creation if never
     * bumped — same COALESCE as {@link Car#effectiveRecency}) is older than the cutoff. Returns
     * the number of rows flipped, for the scheduler's log line. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Car c SET c.status = com.cars.car.CarStatus.EXPIRED
            WHERE c.status = com.cars.car.CarStatus.ACTIVE
              AND COALESCE(c.bumpedAt, c.createdAt) < :cutoff
            """)
    int expireStaleActiveListings(@Param("cutoff") java.time.LocalDateTime cutoff);

    /**
     * Typo-tolerant make search — pg_trgm {@code similarity()} scores a misspelled query
     * ("byuik") against the real value ("Buick") by shared 3-letter fragments, no external
     * AI/API call. {@code %} operator (uses the session's similarity_threshold, default 0.3)
     * pre-filters candidates so the GIN trigram index can be used; plain ILIKE is added so
     * short/exact prefixes (weak trigram signal below ~4 chars) still match reliably.
     */
    @Query(value = """
            SELECT make, COUNT(*) AS cnt, MAX(similarity(make, :q)) AS sim
            FROM cars
            WHERE status = 'ACTIVE'
              AND make IS NOT NULL AND TRIM(make) <> ''
              AND (make % :q OR make ILIKE '%' || :q || '%')
            GROUP BY make
            ORDER BY sim DESC, cnt DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> searchMakesFuzzy(@Param("q") String query, @Param("limit") int limit);

    /** Same idea as {@link #searchMakesFuzzy}, scoped to make+model pairs — matches on either
     * field so "byuik encore" and "buick enkor" both still find "Buick Encore". */
    @Query(value = """
            SELECT make, model, COUNT(*) AS cnt,
                   MAX(GREATEST(similarity(make, :q), similarity(model, :q))) AS sim
            FROM cars
            WHERE status = 'ACTIVE'
              AND make IS NOT NULL AND TRIM(make) <> ''
              AND model IS NOT NULL AND TRIM(model) <> ''
              AND (make % :q OR model % :q OR make ILIKE '%' || :q || '%' OR model ILIKE '%' || :q || '%')
            GROUP BY make, model
            ORDER BY sim DESC, cnt DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Object[]> searchModelsFuzzy(@Param("q") String query, @Param("limit") int limit);

    /** Seller user ids (dealer owner, else private owner) of listings in a status changed in a window —
     * one id per listing, resolved in the query so no lazy association is touched outside a session. */
    @Query("SELECT COALESCE(du.id, o.id) FROM Car c LEFT JOIN c.dealer d LEFT JOIN d.user du LEFT JOIN c.owner o "
            + "WHERE c.status = :status AND c.updatedAt BETWEEN :from AND :to")
    java.util.List<Long> findSellerUserIdsByStatusAndUpdatedAtBetween(@Param("status") CarStatus status,
                                                                      @Param("from") java.time.LocalDateTime from,
                                                                      @Param("to") java.time.LocalDateTime to);

    @Query("SELECT c.id FROM Car c WHERE c.status = :status AND c.updatedAt < :cutoff")
    java.util.List<Long> findIdsByStatusAndUpdatedAtBefore(@Param("status") CarStatus status,
                                                           @Param("cutoff") java.time.LocalDateTime cutoff);
}
