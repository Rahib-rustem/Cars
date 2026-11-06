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

    /** Incoming inquiries for a private (non-dealer) seller's own listings — the
     * BUYER-role equivalent of findByCarDealerId, for individual sellers. */
    @EntityGraph(attributePaths = {"car", "car.dealer", "car.dealer.user", "car.owner", "car.media"})
    Page<Inquiry> findByCarOwnerId(Long ownerId, Pageable pageable);

    @EntityGraph(attributePaths = {"car", "car.dealer", "car.dealer.user", "car.owner", "car.media"})
    Page<Inquiry> findByBuyerId(Long buyerId, Pageable pageable);

    /** Unified "my messages" for a user — threads where they're the buyer, plus threads on
     * listings they privately own. Dealer-owned cars have no car.owner, so no double counting
     * with findByCarDealerId (dealers keep their own dashboard inbox). */
    @EntityGraph(attributePaths = {"car", "car.dealer", "car.dealer.user", "car.owner", "car.media"})
    @Query("SELECT i FROM Inquiry i LEFT JOIN i.car c LEFT JOIN c.owner o " +
            "WHERE i.buyer.id = :userId OR o.id = :userId")
    Page<Inquiry> findMyInquiries(@Param("userId") Long userId, Pageable pageable);

    /** Mobile unified inbox also includes inquiries received by a dealer account — the owner's
     * or, since 2026-11-05, the salon a team member works in. */
    @EntityGraph(attributePaths = {"car", "car.dealer", "car.dealer.user", "car.owner", "car.media"})
    @Query("SELECT DISTINCT i FROM Inquiry i LEFT JOIN i.car c LEFT JOIN c.owner o " +
            "LEFT JOIN c.dealer d LEFT JOIN d.user du " +
            "WHERE i.buyer.id = :userId OR o.id = :userId OR du.id = :userId OR d.id IN (SELECT op.dealer.id FROM DealerOperator op WHERE op.user.id = :userId AND op.status = com.cars.dealer.DealerOperator.Status.ACTIVE)")
    Page<Inquiry> findMobileInquiries(@Param("userId") Long userId, Pageable pageable);

    /** Threads with something new for this user to see — each side tracks its own unread
     * flag (buyerRead / read), cleared independently by markAsRead when that participant
     * opens the thread. */
    @Query("SELECT COUNT(i) FROM Inquiry i LEFT JOIN i.car c LEFT JOIN c.owner o " +
            "WHERE (i.buyer.id = :userId AND i.buyerRead = false) " +
            "OR (o.id = :userId AND i.read = false)")
    long countAwaitingReplyByUserId(@Param("userId") Long userId);

    @Query("SELECT COUNT(DISTINCT i) FROM Inquiry i LEFT JOIN i.car c LEFT JOIN c.owner o " +
            "LEFT JOIN c.dealer d LEFT JOIN d.user du " +
            "WHERE (i.buyer.id = :userId AND i.buyerRead = false) " +
            "OR (o.id = :userId AND i.read = false) " +
            "OR ((du.id = :userId OR d.id IN (SELECT op.dealer.id FROM DealerOperator op WHERE op.user.id = :userId AND op.status = com.cars.dealer.DealerOperator.Status.ACTIVE)) AND i.read = false)")
    long countMobileUnreadByUserId(@Param("userId") Long userId);
    Page<Inquiry> findByCarDealerIdAndRead(Long dealerId, boolean read, Pageable pageable);

    Page<Inquiry> findByCarDealerIdAndDealerStatus(Long dealerId, InquiryDealerStatus status, Pageable pageable);

    @Query("SELECT i.dealerStatus, COUNT(i) FROM Inquiry i WHERE i.car.dealer.id = :dealerId GROUP BY i.dealerStatus")
    java.util.List<Object[]> countByDealerStatus(@Param("dealerId") Long dealerId);
    long countByCarDealerIdAndReadFalse(Long dealerId);
    long countByCarDealerIdAndCreatedAtAfter(Long dealerId, java.time.LocalDateTime after);

    Optional<Inquiry> findByCarIdAndBuyerId(Long carId, Long buyerId);

    Optional<Inquiry> findFirstByCarIdAndBuyerIdOrderByCreatedAtDesc(Long carId, Long buyerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Inquiry i WHERE i.buyer.id = :userId")
    void deleteByBuyerId(@Param("userId") Long userId);
}
