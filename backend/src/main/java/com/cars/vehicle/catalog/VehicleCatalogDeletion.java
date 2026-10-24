package com.cars.vehicle.catalog;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * One catalog row deleted in the admin panel, kept until scripts/export-admin-catalog-edits.py
 * removes it from the JSON shards (V107). Without it the JSON → DB resync would put the row back.
 */
@Entity
@Table(name = "vehicle_catalog_deletions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VehicleCatalogDeletion {

    public enum Entity { MAKE, MODEL_GROUP, MODEL, GENERATION, MODIFICATION, CATEGORY, REFERENCE_OPTION }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Entity entity;

    @Column(name = "legacy_source_id")
    private String legacySourceId;

    @Column(name = "make_legacy_id")
    private String makeLegacyId;

    @Column(name = "model_legacy_id")
    private String modelLegacyId;

    @Column(name = "option_type")
    private String optionType;

    private String name;

    @Column(name = "years_label")
    private String yearsLabel;

    @Column(name = "deleted_at", nullable = false)
    @Builder.Default
    private LocalDateTime deletedAt = LocalDateTime.now();

    @Column(name = "exported_at")
    private LocalDateTime exportedAt;
}
