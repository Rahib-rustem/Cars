package com.cars.vehicle.catalog;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "vehicle_modifications")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VehicleModification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "legacy_source_id", unique = true)
    private String legacySourceId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "generation_id", nullable = false)
    private VehicleGeneration generation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private VehicleCategory category;

    @Column(name = "option_name")
    private String optionName;

    /** Verbatim source snapshot — see V53 comment; may drift from {@code generation.getName()}. */
    @Column(name = "generation_name_snapshot")
    private String generationNameSnapshot;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fuel_type_option_id")
    private VehicleReferenceOption fuelTypeOption;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gear_option_id")
    private VehicleReferenceOption gearOption;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transmission_option_id")
    private VehicleReferenceOption transmissionOption;

    @Column(name = "engine_capacity_liters", precision = 6, scale = 2)
    private BigDecimal engineCapacityLiters;

    @Column(name = "engine_volume_cc")
    private Integer engineVolumeCc;

    @Column(name = "power_hp")
    private Integer powerHp;

    private Integer seats;

    /** Every seat count the source offers for this modification (V108); null → just {@link #seats}. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "seats_options", columnDefinition = "jsonb")
    private List<Integer> seatsOptions;

    /** Years the source's posting form offers this modification under (V108); null → every year. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "offered_years", columnDefinition = "jsonb")
    private List<Integer> offeredYears;

    private Integer doors;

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
