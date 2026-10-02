package com.cars.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ListingReportRepository extends JpaRepository<ListingReport, Long> {

    @EntityGraph(attributePaths = {"car", "reporter"})
    Page<ListingReport> findAllByOrderByCreatedAtDesc(Pageable pageable);

    boolean existsByCarIdAndReporterId(Long carId, Long reporterId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM ListingReport r WHERE r.reporter.id = :userId")
    void deleteByReporterId(@Param("userId") Long userId);
}
