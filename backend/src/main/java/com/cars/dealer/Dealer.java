package com.cars.dealer;

import com.cars.car.Car;
import com.cars.user.User;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "dealers")
@EntityListeners({AuditingEntityListener.class, DealerPublicPageListener.class})
// Batches lazy Dealer proxy loads (e.g. Car.dealer across a page of search/listing results)
// into one IN-clause query instead of one query per row — see Car.java's dealer field.
@org.hibernate.annotations.BatchSize(size = 48)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Dealer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String companyName;

    @Column(length = 4000)
    private String description;

    /** Optional one-line activity subtitle on the public dealer card. */
    @Column(length = 80)
    private String tagline;

    private String logoUrl;
    private String website;
    /** Primary/first location — mirrors addresses[0] for list cards & legacy clients. */
    private String address;

    /** Branch locations for salons with more than one address. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "addresses", columnDefinition = "jsonb")
    @Builder.Default
    private List<String> addresses = new ArrayList<>();

    private String city;
    private String country;
    private String phone;
    /** Optional public salon contact email — distinct from the account's login email (User.email). */
    private String email;

    @Column(nullable = false)
    @Builder.Default
    private boolean verified = false;

    private String coverPhotoUrl;

    /** Ordered cover photos for public header carousel. First mirrors coverPhotoUrl. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "cover_photo_urls", columnDefinition = "jsonb")
    @Builder.Default
    private List<String> coverPhotoUrls = new ArrayList<>();

    private String whatsapp;
    @Column(columnDefinition = "TEXT")
    private String workingHours;

    @Builder.Default
    private Boolean offersFinancing = false;
    @Builder.Default
    private Boolean offersTradeIn = false;
    @Builder.Default
    private Boolean offersWarranty = false;
    @Builder.Default
    private Boolean offersTestDrive = false;

    @Column(unique = true)
    private String slug;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private DealerTier tier = DealerTier.TIER_1;

    @Enumerated(EnumType.STRING)
    @Column(name = "salon_status", nullable = false)
    @Builder.Default
    private SalonStatus salonStatus = SalonStatus.NONE;

    @Enumerated(EnumType.STRING)
    @Column(name = "business_type", nullable = false)
    @Builder.Default
    private DealerBusinessType businessType = DealerBusinessType.SHOWROOM;

    /** Official distributor / representative status. Stamps isOfficial = true on all in-stock listings. */
    @Column(name = "official_representative", nullable = false)
    @Builder.Default
    private boolean officialRepresentative = false;

    /** Optional physical location. Does not gate the Salon listing chip. */
    @Column(name = "operates_salon", nullable = false)
    @Builder.Default
    private boolean operatesSalon = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "pending_profile", columnDefinition = "jsonb")
    private SalonProfileData pendingProfile;

    @Enumerated(EnumType.STRING)
    @Column(name = "profile_change_status", nullable = false)
    @Builder.Default
    private ProfileChangeStatus profileChangeStatus = ProfileChangeStatus.NONE;

    @Column(name = "profile_reject_reason", columnDefinition = "TEXT")
    private String profileRejectReason;

    private LocalDateTime verifiedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "verified_by")
    @JsonIgnore
    private User verifiedBy;

    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    @JsonIgnore
    private User user;

    @OneToMany(mappedBy = "dealer", cascade = CascadeType.ALL)
    @Builder.Default
    @JsonIgnore
    private List<Car> cars = new ArrayList<>();

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    /** Public catalog + Salon badge only when ACTIVE. */
    public boolean isSalonActive() {
        return salonStatus == SalonStatus.ACTIVE;
    }
}
