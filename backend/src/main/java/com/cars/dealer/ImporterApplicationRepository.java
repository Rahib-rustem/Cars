package com.cars.dealer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ImporterApplicationRepository extends JpaRepository<ImporterApplication, Long> {
    Optional<ImporterApplication> findFirstByUserIdOrderByCreatedAtDesc(Long userId);
    Page<ImporterApplication> findByStatusOrderByCreatedAtAsc(ImporterApplicationStatus status, Pageable pageable);
}
