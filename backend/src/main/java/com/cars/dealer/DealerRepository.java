package com.cars.dealer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DealerRepository extends JpaRepository<Dealer, Long>, JpaSpecificationExecutor<Dealer> {

    /**
     * The salon this user works in — as its owner, or as an active team member (2026-11-05: before
     * teams this was the owner only). Every "which dealer is acting" lookup goes through here;
     * what the user may do there is {@link DealerAccessService}'s job.
     */
    @Query("""
            SELECT d FROM Dealer d
            WHERE d.user.id = :userId
               OR d.id IN (SELECT o.dealer.id FROM DealerOperator o
                           WHERE o.user.id = :userId AND o.status = com.cars.dealer.DealerOperator.Status.ACTIVE)
            """)
    Optional<Dealer> findByUserId(@Param("userId") Long userId);

    /** The salon this user owns (never a membership). */
    @Query("SELECT d FROM Dealer d WHERE d.user.id = :userId")
    Optional<Dealer> findOwnedByUserId(@Param("userId") Long userId);

    Optional<Dealer> findBySlug(String slug);

    boolean existsByUserId(Long userId);

    boolean existsBySlug(String slug);

    /** Case-insensitive company-name uniqueness across all dealers (any status). */
    boolean existsByCompanyNameIgnoreCase(String companyName);

    /** Same, ignoring the salon being renamed. */
    boolean existsByCompanyNameIgnoreCaseAndIdNot(String companyName, Long id);

    Page<Dealer> findByVerified(boolean verified, Pageable pageable);

    Page<Dealer> findByTier(DealerTier tier, Pageable pageable);

    Page<Dealer> findBySalonStatus(SalonStatus salonStatus, Pageable pageable);

    long countByVerified(boolean verified);

    long countBySalonStatus(SalonStatus salonStatus);

    @Query("""
            SELECT d FROM Dealer d
            WHERE d.salonStatus = com.cars.dealer.SalonStatus.PENDING_REVIEW
               OR d.profileChangeStatus = com.cars.dealer.ProfileChangeStatus.PENDING
            ORDER BY d.updatedAt ASC
            """)
    Page<Dealer> findPendingSalonReviews(Pageable pageable);

    @Query("""
            SELECT d.id FROM Dealer d
            WHERE d.salonStatus = com.cars.dealer.SalonStatus.PENDING_REVIEW
               OR d.profileChangeStatus = com.cars.dealer.ProfileChangeStatus.PENDING
            ORDER BY d.updatedAt ASC
            """)
    List<Long> findPendingSalonReviewIds();

    @Query("""
            SELECT d FROM Dealer d
            WHERE d.salonStatus = com.cars.dealer.SalonStatus.ACTIVE
              AND (
                :search IS NULL OR :search = ''
                OR LOWER(d.companyName) LIKE LOWER(CONCAT('%', :search, '%')) ESCAPE '\\'
                OR LOWER(COALESCE(d.city, '')) LIKE LOWER(CONCAT('%', :search, '%')) ESCAPE '\\'
                OR LOWER(COALESCE(d.address, '')) LIKE LOWER(CONCAT('%', :search, '%')) ESCAPE '\\'
              )
            """)
    Page<Dealer> findActivePublic(
            @Param("search") String search,
            Pageable pageable
    );

    // Statistics
    @Query(value = """
            SELECT DATE_TRUNC('month', created_at) AS month, COUNT(*) AS count
            FROM dealers
            WHERE created_at >= NOW() - INTERVAL '1 month' * :months
            GROUP BY DATE_TRUNC('month', created_at)
            ORDER BY month
            """, nativeQuery = true)
    List<Object[]> findMonthlyDealerCounts(@Param("months") int months);

    @Query("""
            SELECT d.slug, d.id, COALESCE(d.updatedAt, d.createdAt)
            FROM Dealer d
            WHERE d.salonStatus = com.cars.dealer.SalonStatus.ACTIVE
            """)
    List<Object[]> findSitemapEntries();
}
