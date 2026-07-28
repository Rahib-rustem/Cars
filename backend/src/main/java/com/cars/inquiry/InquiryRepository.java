package com.cars.inquiry;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InquiryRepository extends JpaRepository<Inquiry, Long> {
    Page<Inquiry> findByCarDealerId(Long dealerId, Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.dealer", "car.dealer.user", "car.owner", "car.media"})
    Page<Inquiry> findByBuyerId(Long buyerId, Pageable pageable);
    Page<Inquiry> findByCarDealerIdAndRead(Long dealerId, boolean read, Pageable pageable);
    long countByCarDealerIdAndReadFalse(Long dealerId);
    long countByCarDealerIdAndCreatedAtAfter(Long dealerId, java.time.LocalDateTime after);

    Optional<Inquiry> findByCarIdAndBuyerId(Long carId, Long buyerId);

    Optional<Inquiry> findFirstByCarIdAndBuyerIdOrderByCreatedAtDesc(Long carId, Long buyerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Inquiry i WHERE i.buyer.id = :userId")
    void deleteByBuyerId(@Param("userId") Long userId);
}
