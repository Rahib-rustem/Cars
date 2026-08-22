package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleModelRepository extends JpaRepository<VehicleModel, Long> {

    Optional<VehicleModel> findByLegacySourceId(String legacySourceId);

    Page<VehicleModel> findByMakeId(Long makeId, Pageable pageable);

    Page<VehicleModel> findByMakeIdAndNameContainingIgnoreCase(Long makeId, String name, Pageable pageable);

    List<VehicleModel> findAllByMakeIdOrderByNameAsc(Long makeId);

    /** Popular first (curated rank via sortOrder), then the rest in name order — feeds the
     * create-listing model picker so popular models never need a separate sort step. */
    List<VehicleModel> findAllByOrderByPopularDescSortOrderAscNameAsc();

    long countByMakeId(Long makeId);

    @Query("select m.legacySourceId from VehicleModel m where m.legacySourceId is not null")
    List<String> findAllLegacySourceIds();
}
