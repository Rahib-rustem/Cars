package com.cars.admin;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AdminProfileRepository extends JpaRepository<AdminProfile, Long> {
    Optional<AdminProfile> findByUserId(Long userId);

    @Query("""
            SELECT DISTINCT ap FROM AdminProfile ap
            JOIN FETCH ap.user
            LEFT JOIN FETCH ap.role r
            LEFT JOIN FETCH r.permissions
            ORDER BY ap.createdAt DESC
            """)
    List<AdminProfile> findAllWithDetailsOrderByCreatedAtDesc();

    @Query("""
            SELECT ap FROM AdminProfile ap
            JOIN FETCH ap.user
            LEFT JOIN FETCH ap.role r
            LEFT JOIN FETCH r.permissions
            WHERE ap.userId = :userId
            """)
    Optional<AdminProfile> findByUserIdWithDetails(Long userId);

    long countByRole_Id(Long roleId);

    @Query("""
            SELECT ap FROM AdminProfile ap
            JOIN FETCH ap.user
            WHERE ap.role.id = :roleId
            """)
    List<AdminProfile> findAllByRoleIdWithUser(Long roleId);

    /** Serializes first-admin bootstrap across concurrent requests (Postgres). */
    @Query(value = "SELECT pg_advisory_xact_lock(87201401)", nativeQuery = true)
    void acquireBootstrapLock();
}
