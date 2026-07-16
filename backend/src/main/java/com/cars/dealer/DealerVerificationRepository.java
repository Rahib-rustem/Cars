package com.cars.dealer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DealerVerificationRepository extends JpaRepository<DealerVerificationRequest, Long> {

    Page<DealerVerificationRequest> findByStatusOrderByCreatedAtAsc(String status, Pageable pageable);

    Optional<DealerVerificationRequest> findFirstByDealerIdAndStatusOrderByCreatedAtDesc(Long dealerId, String status);

    Optional<DealerVerificationRequest> findFirstByDealerIdOrderByCreatedAtDesc(Long dealerId);

    boolean existsByDealerIdAndStatus(Long dealerId, String status);
}
