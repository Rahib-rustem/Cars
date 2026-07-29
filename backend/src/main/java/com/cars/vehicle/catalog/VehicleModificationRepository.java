package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleModificationRepository extends JpaRepository<VehicleModification, Long> {

    Optional<VehicleModification> findByLegacySourceId(String legacySourceId);

    Page<VehicleModification> findByGenerationId(Long generationId, Pageable pageable);

    List<VehicleModification> findAllByGenerationIdIn(List<Long> generationIds);

    long countByGenerationId(Long generationId);

    /**
     * Eagerly fetches the lazy reference associations so callers can read them after the
     * repository call returns without needing an open Hibernate session (used by
     * VehicleCatalogService's catalog-loading path, which runs outside a request transaction).
     */
    @Query("select m from VehicleModification m "
            + "left join fetch m.category "
            + "left join fetch m.fuelTypeOption "
            + "left join fetch m.gearOption "
            + "left join fetch m.transmissionOption "
            + "where m.generation.id in :generationIds")
    List<VehicleModification> findAllByGenerationIdInWithAssociations(List<Long> generationIds);

    @Query("select m.legacySourceId from VehicleModification m where m.legacySourceId is not null")
    List<String> findAllLegacySourceIds();
}
