package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleGenerationRepository extends JpaRepository<VehicleGeneration, Long> {

    /** legacy_source_id is only unique within a model — see V53's composite constraint. */
    Optional<VehicleGeneration> findByModelIdAndLegacySourceId(Long modelId, String legacySourceId);

    Page<VehicleGeneration> findByModelId(Long modelId, Pageable pageable);

    List<VehicleGeneration> findAllByModelIdOrderByYearFromDesc(Long modelId);

    List<VehicleGeneration> findAllByModelIdIn(List<Long> modelIds);

    long countByModelId(Long modelId);

    @Query("select g.model.id, g.legacySourceId from VehicleGeneration g where g.legacySourceId is not null")
    List<Object[]> findAllModelIdAndLegacySourceIdPairs();
}
