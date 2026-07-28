package com.cars.dealer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ImporterApplicationRepository extends JpaRepository<ImporterApplication, Long> {
    Optional<ImporterApplication> findFirstByUserIdOrderByCreatedAtDesc(Long userId);
    Page<ImporterApplication> findByStatusOrderByCreatedAtAsc(ImporterApplicationStatus status, Pageable pageable);

    boolean existsByUserIdAndStatus(Long userId, ImporterApplicationStatus status);

    void deleteByUserId(Long userId);

    @Query("select a.id from ImporterApplication a where a.status = :status order by a.createdAt asc")
    List<Long> findIdsByStatusOrderByCreatedAtAsc(@Param("status") ImporterApplicationStatus status);

    long countByStatus(ImporterApplicationStatus status);
}
