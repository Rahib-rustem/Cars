package com.cars.favorite;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    boolean existsByUserIdAndCarId(Long userId, Long carId);

    Optional<Favorite> findByUserIdAndCarId(Long userId, Long carId);

    long countByUserId(Long userId);

    void deleteByUserIdAndCarId(Long userId, Long carId);

    @Query("""
            SELECT f FROM Favorite f
            WHERE f.user.id = :userId
            ORDER BY f.createdAt DESC
            """)
    Page<Favorite> findByUserId(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT f.car.id FROM Favorite f WHERE f.user.id = :userId ORDER BY f.createdAt DESC")
    List<Long> findCarIdsByUserId(@Param("userId") Long userId);
}
