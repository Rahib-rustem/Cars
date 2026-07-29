package com.cars.vehicle.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface VehicleReferenceOptionRepository extends JpaRepository<VehicleReferenceOption, Long> {

    Optional<VehicleReferenceOption> findByOptionTypeAndLegacySourceId(
            VehicleReferenceOptionType optionType, String legacySourceId);

    Page<VehicleReferenceOption> findByOptionTypeAndNameContainingIgnoreCase(
            VehicleReferenceOptionType optionType, String name, Pageable pageable);

    Page<VehicleReferenceOption> findByOptionType(VehicleReferenceOptionType optionType, Pageable pageable);

    List<VehicleReferenceOption> findAllByOptionTypeOrderBySortOrderAscNameAsc(VehicleReferenceOptionType optionType);

    @Query("select o.optionType, o.legacySourceId from VehicleReferenceOption o where o.legacySourceId is not null")
    List<Object[]> findAllTypeAndLegacySourceIdPairs();
}
