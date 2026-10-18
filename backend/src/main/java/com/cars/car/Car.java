package com.cars.car;

import com.cars.dealer.Dealer;
import com.cars.inquiry.Inquiry;
import com.cars.media.CarMedia;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cars")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Car {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String make;

    @Column(nullable = false)
    private String model;

    @Column(nullable = false)
    private Integer year;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 3)
    @Builder.Default
    private PriceCurrency priceCurrency = PriceCurrency.AZN;

    @Column(nullable = false)
    private Integer mileage;

    /** Display preference only — mileage value is always stored as kilometres. */
    @Enumerated(EnumType.STRING)
    @Column(name = "mileage_unit", nullable = false, length = 2)
    @Builder.Default
    private MileageUnit mileageUnit = MileageUnit.km;

    @Column(nullable = false)
    private String color;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FuelType fuelType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Transmission transmission;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CarCondition condition;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private CarStatus status = CarStatus.PENDING_REVIEW;

    private String bodyType;
    private Integer engineSize;
    private Integer horsepower;
    /** Electric/plug-in hybrid only — kWh. Null for combustion-only listings. */
    @Column(precision = 6, scale = 2)
    private BigDecimal batteryCapacity;
    private Integer doors;
    private Integer seats;

    private String generationId;
    private String modificationId;
    private String drivetrain;
    private String marketId;

    @Column(length = 2000)
    private String extras;

    @Column(length = 4000)
    private String description;

    private String vin;
    private String location;
    private String country;

    /** Listing contact shown to buyers (may differ from account profile). */
    private String contactName;
    private String contactPhone;
    private String contactEmail;

    @Column(name = "mobile_submission_key", length = 64)
    private String mobileSubmissionKey;

    @Column(name = "mobile_submission_user_id")
    private Long mobileSubmissionUserId;

    @Column(nullable = false)
    @Builder.Default
    private Integer viewCount = 0;

    /** Last time the owner "bumped" this listing to the top of search results. Null if
     * never bumped — eligibility is computed from max(createdAt, bumpedAt) + 24h. */
    private LocalDateTime bumpedAt;

    /** Read-only, computed in SQL — "newest" sort orders by this, not bumpedAt directly.
     * Hibernate's Criteria API (which every Specification-based query, i.e. all of them,
     * goes through) doesn't support NULLS LAST/FIRST hints at all ("Applying Null Precedence
     * using Criteria Queries is not yet supported"), and the DB default for `ORDER BY
     * bumped_at DESC` is NULLS FIRST — the opposite of what "newest" needs, since almost every
     * listing has a null bumpedAt. COALESCE folds the never-bumped case onto createdAt before
     * sorting, so there's no null left to mis-order in the first place. See CatalogSort. */
    @org.hibernate.annotations.Formula("COALESCE(bumped_at, created_at)")
    private LocalDateTime effectiveRecency;

    // Listing condition badges (set by dealer)
    private Boolean isOfficial       = false;
    private Boolean hasShowroom      = false;
    private Boolean vinVerified      = false;
    private Boolean availableByOrder = false;
    /**
     * Legacy (pre-V98) by-order answer "price includes transport and customs". Still stored for
     * older mobile builds; the display is driven by {@link #customsShown} / {@link #transportCost}.
     */
    private Boolean customsIncluded;
    /** By-order: the dealer chose to show customs (and optional shipping) on top of the price. */
    private Boolean customsShown;
    /** By-order: made in / shipped from (government commerceType); null = legacy row → OTHER. */
    @Enumerated(EnumType.STRING)
    @Column(length = 16)
    private com.cars.customs.CustomsOrigin customsOrigin;
    /** By-order: shipping (cargo) cost is already in the price — the costs block's switch. */
    private Boolean transportIncluded;
    /** Legacy (older mobile builds): shipping amount on top of the price; the web no longer sends it. */
    @Column(precision = 12, scale = 2)
    private BigDecimal transportCost;
    @Enumerated(EnumType.STRING)
    @Column(length = 3)
    private PriceCurrency transportCostCurrency;
    /**
     * Server-computed snapshot of the State Customs Committee calculator for by-order listings
     * (see CarService#applyCustomsDutyEstimate) — never accepted from client input. AZN.
     * Null when not by-order, or when the government API was unavailable at save time.
     */
    private BigDecimal customsDutyEstimate;
    /** Line-by-line breakdown ([{code,name,value}], AZN) returned alongside the estimate. */
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
    @Column(name = "customs_duty_breakdown", columnDefinition = "jsonb")
    private com.fasterxml.jackson.databind.JsonNode customsDutyBreakdown;
    /** AZN-per-USD rate the government applied for this estimate. */
    private BigDecimal customsDutyUsdCourse;
    private LocalDateTime customsDutyCalculatedAt;
    private Boolean creditAvailable  = false;
    private BigDecimal creditRate;
    private Boolean barterPossible   = false;

    /** Vehicle history / condition flags (independent of NEW/USED). */
    @Builder.Default
    private Boolean hasHit = false;
    @Builder.Default
    private Boolean painted = false;
    @Builder.Default
    private Boolean forParts = false;

    // AI price intelligence (computed nightly)
    @Enumerated(EnumType.STRING)
    private PriceBadge priceBadge;
    private BigDecimal estimatedFairPrice;
    private LocalDateTime priceBadgeUpdatedAt;

    // SEO slug + moderation
    @Column(unique = true)
    private String slug;
    private String rejectionReason;

    @Column(length = 20)
    private String moderationDecision;

    @Column(length = 40)
    private String moderationProvider;

    @Column(precision = 4, scale = 3)
    private java.math.BigDecimal moderationConfidence;

    private LocalDateTime moderationCheckedAt;

    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String moderationRawJson;

    // Batch-fetching for these two (see @BatchSize on Dealer.java/User.java — for a @ManyToOne,
    // Hibernate reads that annotation off the TARGET entity class, not this field) turns the
    // N+1 that CarResponse.from() otherwise causes — it unconditionally touches dealer/owner
    // for every row — into one batched IN-clause query per page instead of one query per row.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dealer_id")
    private Dealer dealer;

    /** Private seller when listing is not posted via a dealership. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private com.cars.user.User owner;

    @OneToMany(mappedBy = "car", cascade = CascadeType.ALL, orphanRemoval = true)
    @org.hibernate.annotations.BatchSize(size = 48)
    @Builder.Default
    private List<CarMedia> media = new ArrayList<>();

    @OneToMany(mappedBy = "car", cascade = CascadeType.ALL)
    @Builder.Default
    private List<Inquiry> inquiries = new ArrayList<>();

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    public boolean isOwnedBy(Long userId) {
        if (userId == null) {
            return false;
        }
        if (dealer != null && dealer.getUser().getId().equals(userId)) {
            return true;
        }
        return owner != null && owner.getId().equals(userId);
    }

    public com.cars.user.User getSellerUser() {
        if (dealer != null) {
            return dealer.getUser();
        }
        return owner;
    }

    public String getSellerDisplayName() {
        if (dealer != null) {
            return dealer.getCompanyName();
        }
        if (owner != null) {
            return owner.getFirstName() + " " + owner.getLastName();
        }
        return null;
    }
}
