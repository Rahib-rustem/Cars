package com.cars.dealer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BusinessApplicationRepository extends JpaRepository<BusinessApplication, Long> {
    Optional<BusinessApplication> findFirstByUserIdOrderByCreatedAtDesc(Long userId);
    Page<BusinessApplication> findByStatusOrderByCreatedAtAsc(BusinessApplicationStatus status, Pageable pageable);

    boolean existsByUserIdAndStatus(Long userId, BusinessApplicationStatus status);

    /**
     * True when another user already has a PENDING application for this company name
     * (case-insensitive). Excludes {@code userId} so re-submitting your own pending
     * application with the same name is allowed.
     */
    @Query("""
            select count(a) > 0 from BusinessApplication a
            where a.status = com.cars.dealer.BusinessApplicationStatus.PENDING
              and lower(a.companyName) = lower(:companyName)
              and a.user.id <> :userId
            """)
    boolean existsPendingWithCompanyNameForOtherUser(
            @Param("companyName") String companyName,
            @Param("userId") Long userId);

    void deleteByUserId(Long userId);

    @Query("select a.id from BusinessApplication a where a.status = :status order by a.createdAt asc")
    List<Long> findIdsByStatusOrderByCreatedAtAsc(@Param("status") BusinessApplicationStatus status);

    long countByStatus(BusinessApplicationStatus status);
}
