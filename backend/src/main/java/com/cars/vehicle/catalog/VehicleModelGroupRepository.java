package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleModelGroupRepository extends JpaRepository<VehicleModelGroup, Long> {

    Optional<VehicleModelGroup> findByLegacySourceId(String legacySourceId);

    Page<VehicleModelGroup> findByMakeId(Long makeId, Pageable pageable);

    List<VehicleModelGroup> findAllByMakeIdOrderByNameAsc(Long makeId);

    @Query("select g.legacySourceId from VehicleModelGroup g where g.legacySourceId is not null")
    List<String> findAllLegacySourceIds();
}
