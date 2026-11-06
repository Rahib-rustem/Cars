package com.cars.dashboard;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DealerReplyTemplateRepository extends JpaRepository<DealerReplyTemplate, Long> {

    List<DealerReplyTemplate> findByDealerIdOrderBySortOrderAscIdAsc(Long dealerId);

    Optional<DealerReplyTemplate> findByIdAndDealerId(Long id, Long dealerId);

    long countByDealerId(Long dealerId);
}
