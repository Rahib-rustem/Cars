package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleGenerationRepository extends JpaRepository<VehicleGeneration, Long> {

    /**
     * legacy_source_id can repeat within a model (K2, V105) — the oldest row is the one that owns
     * the plain source id; a later one carries its own public_id.
     */
    Optional<VehicleGeneration> findFirstByModelIdAndLegacySourceIdOrderByIdAsc(Long modelId, String legacySourceId);

    Page<VehicleGeneration> findByModelId(Long modelId, Pageable pageable);

    List<VehicleGeneration> findAllByModelIdOrderByYearFromDesc(Long modelId);

    List<VehicleGeneration> findAllByModelIdIn(List<Long> modelIds);

    long countByModelId(Long modelId);

    Optional<VehicleGeneration> findFirstByModelIdAndLegacySourceIdAndNameAndYearsLabelOrderByIdAsc(
            Long modelId, String legacySourceId, String name, String yearsLabel);

    /** (modelId, legacySourceId, name, yearsLabel) of every source-backed generation — the K2-safe identity (V106). */
    @Query("select g.model.id, g.legacySourceId, g.name, g.yearsLabel from VehicleGeneration g where g.legacySourceId is not null")
    List<Object[]> findAllModelIdLegacySourceIdNamesAndYears();
}
