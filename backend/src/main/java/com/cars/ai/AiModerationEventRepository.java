package com.cars.ai;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiModerationEventRepository extends JpaRepository<AiModerationEvent, Long> {

    Page<AiModerationEvent> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<AiModerationEvent> findByCarIdOrderByCreatedAtDesc(Long carId, Pageable pageable);
}
