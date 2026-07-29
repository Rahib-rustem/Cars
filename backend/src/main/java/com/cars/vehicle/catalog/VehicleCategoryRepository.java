package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleCategoryRepository extends JpaRepository<VehicleCategory, Long> {

    Optional<VehicleCategory> findByLegacySourceId(String legacySourceId);

    Page<VehicleCategory> findByNameContainingIgnoreCase(String name, Pageable pageable);

    List<VehicleCategory> findAllByOrderByNameAsc();

    @Query("select c.legacySourceId from VehicleCategory c where c.legacySourceId is not null")
    List<String> findAllLegacySourceIds();
}
