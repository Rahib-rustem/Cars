package com.cars.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface OtpRepository extends JpaRepository<OtpCode, Long> {

    Optional<OtpCode> findFirstByPhoneAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(
            String phone, LocalDateTime now
    );

    // Count recent codes to enforce rate limiting (max 3 per 10 minutes)
    @Query("SELECT COUNT(o) FROM OtpCode o WHERE o.phone = :phone AND o.createdAt >= :since")
    long countRecentByPhone(@Param("phone") String phone, @Param("since") LocalDateTime since);

    /** Runs in a REQUIRES_NEW tx from OtpService so the count survives the verify rollback. */
    @Modifying
    @Query("UPDATE OtpCode o SET o.attempts = o.attempts + 1 WHERE o.id = :id")
    void incrementAttempts(@Param("id") Long id);

    /**
     * Claims one comparison slot atomically — the row lock makes parallel verifies queue, so at
     * most {@code max} comparisons ever happen per code. Runs in REQUIRES_NEW so a claimed slot
     * stays spent when the verify then fails. @return 1 if claimed, 0 if the limit is reached.
     */
    @Modifying
    @Query("UPDATE OtpCode o SET o.attempts = o.attempts + 1 WHERE o.id = :id AND o.attempts < :max")
    int claimAttempt(@Param("id") Long id, @Param("max") int max);

    /** Marks the code used only if nobody did first. @return 1 for the one winner, 0 otherwise. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE OtpCode o SET o.used = true WHERE o.id = :id AND o.used = false")
    int markUsed(@Param("id") Long id);

    // Cleanup expired/used codes
    @Modifying
    @Query("DELETE FROM OtpCode o WHERE o.expiresAt < :now OR o.used = true")
    void deleteExpiredAndUsed(@Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM OtpCode o WHERE o.phone = :phone")
    void deleteByPhone(@Param("phone") String phone);
}
