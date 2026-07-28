package com.cars.ai;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AiModerationEventRepository extends JpaRepository<AiModerationEvent, Long> {

    Page<AiModerationEvent> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<AiModerationEvent> findByCarIdOrderByCreatedAtDesc(Long carId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM AiModerationEvent e WHERE e.userId = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
