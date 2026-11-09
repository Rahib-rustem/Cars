package com.cars.dealer;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface DealerInvitationRepository extends JpaRepository<DealerInvitation, Long> {

    Optional<DealerInvitation> findByDealerIdAndPhoneAndStatus(Long dealerId, String phone, DealerInvitation.Status status);

    List<DealerInvitation> findByDealerIdAndStatusOrderByCreatedAtDesc(Long dealerId, DealerInvitation.Status status);

    List<DealerInvitation> findByPhoneAndStatusAndExpiresAtAfterOrderByCreatedAtDesc(String phone, DealerInvitation.Status status, LocalDateTime now);

    long countByDealerIdAndStatusAndExpiresAtAfter(Long dealerId, DealerInvitation.Status status, LocalDateTime now);
}
