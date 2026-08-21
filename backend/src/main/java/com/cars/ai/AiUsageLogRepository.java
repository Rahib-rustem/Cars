package com.cars.ai;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface AiUsageLogRepository extends JpaRepository<AiUsageLog, Long> {

    Page<AiUsageLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("""
            SELECT COALESCE(SUM(u.costUsd), 0) FROM AiUsageLog u
            WHERE u.createdAt >= :from AND u.success = true
            """)
    BigDecimal sumCostSince(@Param("from") LocalDateTime from);

    @Query("""
            SELECT u.service, COUNT(u), COALESCE(SUM(u.costUsd), 0),
                   COALESCE(AVG(CASE WHEN u.success = true THEN 1.0 ELSE 0.0 END), 0)
            FROM AiUsageLog u
            WHERE u.createdAt >= :from
            GROUP BY u.service
            """)
    List<Object[]> aggregateByServiceSince(@Param("from") LocalDateTime from);

    @Query("""
            SELECT COUNT(u) FROM AiUsageLog u
            WHERE u.service = :service AND u.createdAt >= :from
            """)
    long countByServiceSince(@Param("service") String service, @Param("from") LocalDateTime from);

    @Query("""
            SELECT COUNT(u) FROM AiUsageLog u
            WHERE u.service = :service AND u.feature = :feature AND u.createdAt >= :from
            """)
    long countByServiceAndFeatureSince(
            @Param("service") String service, @Param("feature") String feature, @Param("from") LocalDateTime from);

    @Query("""
            SELECT COALESCE(SUM(u.costUsd), 0) FROM AiUsageLog u
            WHERE u.service = :service AND u.feature = :feature AND u.createdAt >= :from AND u.success = true
            """)
    BigDecimal sumCostByServiceAndFeatureSince(
            @Param("service") String service, @Param("feature") String feature, @Param("from") LocalDateTime from);

    /** Same as the single-feature variants above, but accepts several (service, feature) name
     * pairs so a naming convention that changed mid-month (e.g. "gemini" -> "google" service key)
     * doesn't silently undercount the per-provider dashboard cards versus the true grand total. */
    @Query("""
            SELECT COUNT(u) FROM AiUsageLog u
            WHERE u.createdAt >= :from AND (
                (u.service = :serviceA AND u.feature = :featureA) OR
                (u.service = :serviceB AND u.feature = :featureB))
            """)
    long countByEitherServiceFeatureSince(
            @Param("serviceA") String serviceA, @Param("featureA") String featureA,
            @Param("serviceB") String serviceB, @Param("featureB") String featureB,
            @Param("from") LocalDateTime from);

    @Query("""
            SELECT COALESCE(SUM(u.costUsd), 0) FROM AiUsageLog u
            WHERE u.createdAt >= :from AND u.success = true AND (
                (u.service = :serviceA AND u.feature = :featureA) OR
                (u.service = :serviceB AND u.feature = :featureB))
            """)
    BigDecimal sumCostByEitherServiceFeatureSince(
            @Param("serviceA") String serviceA, @Param("featureA") String featureA,
            @Param("serviceB") String serviceB, @Param("featureB") String featureB,
            @Param("from") LocalDateTime from);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM AiUsageLog u WHERE u.userId = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
