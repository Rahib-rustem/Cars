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

    Optional<Dealer> findByUserId(Long userId);

    Optional<Dealer> findBySlug(String slug);

    boolean existsByUserId(Long userId);

    boolean existsBySlug(String slug);

    Page<Dealer> findByVerified(boolean verified, Pageable pageable);

    Page<Dealer> findByTier(DealerTier tier, Pageable pageable);

    long countByVerified(boolean verified);

    // Statistics
    @Query(value = """
            SELECT DATE_TRUNC('month', created_at) AS month, COUNT(*) AS count
            FROM dealers
            WHERE created_at >= NOW() - INTERVAL '1 month' * :months
            GROUP BY DATE_TRUNC('month', created_at)
            ORDER BY month
            """, nativeQuery = true)
    List<Object[]> findMonthlyDealerCounts(@Param("months") int months);

    @Query("SELECT d.slug, d.id, COALESCE(d.updatedAt, d.createdAt) FROM Dealer d")
    List<Object[]> findSitemapEntries();
}
