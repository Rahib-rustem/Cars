package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleMakeRepository extends JpaRepository<VehicleMake, Long> {

    Optional<VehicleMake> findByLegacySourceId(String legacySourceId);

    Page<VehicleMake> findByNameContainingIgnoreCase(String name, Pageable pageable);

    List<VehicleMake> findAllByOrderByNameAsc();

    @Query("select m.legacySourceId from VehicleMake m where m.legacySourceId is not null")
    List<String> findAllLegacySourceIds();
}
