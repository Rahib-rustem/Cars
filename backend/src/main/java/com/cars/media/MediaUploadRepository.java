package com.cars.media;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface MediaUploadRepository extends JpaRepository<MediaUpload, Long> {

    Optional<MediaUpload> findByStorageKey(String storageKey);

    /** Row lock: two requests claiming / confirming the same upload are serialised. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from MediaUpload u where u.storageKey = :key")
    Optional<MediaUpload> findByStorageKeyForUpdate(@Param("key") String key);
}
