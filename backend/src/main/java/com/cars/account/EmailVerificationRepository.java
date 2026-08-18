package com.cars.account;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerificationCode, Long> {

    Optional<EmailVerificationCode> findFirstByEmailAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(
            String email, LocalDateTime now
    );

    @Query("SELECT COUNT(c) FROM EmailVerificationCode c WHERE c.email = :email AND c.createdAt >= :since")
    long countRecentByEmail(@Param("email") String email, @Param("since") LocalDateTime since);

    /** Runs in a REQUIRES_NEW tx so the count survives the verify rollback — mirrors OtpRepository. */
    @Modifying
    @Query("UPDATE EmailVerificationCode c SET c.attempts = c.attempts + 1 WHERE c.id = :id")
    void incrementAttempts(@Param("id") Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM EmailVerificationCode c WHERE c.email = :email")
    void deleteByEmail(@Param("email") String email);
}
