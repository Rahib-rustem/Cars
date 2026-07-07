package com.cars.location;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CityRepository extends JpaRepository<City, Long> {

    @Query("""
            SELECT c FROM City c
            WHERE c.active = true
              AND (:search IS NULL OR :search = '' OR
                   LOWER(c.nameAz) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(c.nameEn) LIKE LOWER(CONCAT('%', :search, '%')) OR
                   LOWER(c.nameRu) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY c.sortOrder ASC, c.nameAz ASC
            """)
    List<City> searchActive(@Param("search") String search);
}
