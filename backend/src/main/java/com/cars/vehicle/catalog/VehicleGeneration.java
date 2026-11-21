package com.cars.vehicle.catalog;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "vehicle_generations")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VehicleGeneration {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The source's generation id. Not unique even within {@link #model}: the source reuses one id
     * for two generations (K2), so identity is (model, legacySourceId, name) — see V105.
     */
    @Column(name = "legacy_source_id")
    private String legacySourceId;

    /**
     * Id exposed to the API/listings when it differs from {@link #legacySourceId}: set only for
     * the second generation sharing a source id ("32-2024"). Null → the source id is used.
     */
    @Column(name = "public_id")
    private String publicId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "model_id", nullable = false)
    private VehicleModel model;

    private String name;

    @Column(name = "years_label")
    private String yearsLabel;

    @Column(name = "year_from")
    private Integer yearFrom;

    @Column(name = "year_to")
    private Integer yearTo;

    /**
     * Years under which the source's ad-posting form lists this generation (V108) — it does not
     * follow the production range. Null → the range above decides, as before.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "offered_years", columnDefinition = "jsonb")
    private List<Integer> offeredYears;

    /**
     * The source's form labels this generation with other years under some bodies (V111):
     * {categoryId: label}. Null → yearsLabel for every body.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "years_label_by_category", columnDefinition = "jsonb")
    private java.util.Map<String, String> yearsLabelByCategory;

    /**
     * The source's form names this generation differently under some bodies (V112):
     * {categoryId: name}. Null → name for every body.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "name_by_category", columnDefinition = "jsonb")
    private java.util.Map<String, String> nameByCategory;

    /**
     * Modifications of a sibling generation (same source id) the source's form also lists under this
     * one, with the years it lists them here (V121): [{"id": sourceModId, "offeredYears": [...]}].
     * Null → none.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "shared_modifications", columnDefinition = "jsonb")
    private List<java.util.Map<String, Object>> sharedModifications;

    @Column(name = "photo_url")
    private String photoUrl;

    @Column(name = "thumbnail_url")
    private String thumbnailUrl;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
