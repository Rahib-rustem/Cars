package com.cars.dealer;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DealerOperatorRepository extends JpaRepository<DealerOperator, Long> {

    Optional<DealerOperator> findByUserIdAndStatus(Long userId, DealerOperator.Status status);

    Optional<DealerOperator> findByDealerIdAndUserIdAndStatus(Long dealerId, Long userId, DealerOperator.Status status);

    List<DealerOperator> findByDealerIdAndStatusOrderByCreatedAtAsc(Long dealerId, DealerOperator.Status status);

    long countByDealerIdAndStatus(Long dealerId, DealerOperator.Status status);
}
