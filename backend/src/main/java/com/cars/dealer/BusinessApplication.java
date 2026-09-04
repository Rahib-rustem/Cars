package com.cars.dealer;

import com.cars.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "business_applications")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
public class BusinessApplication {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dealer_id")
    private Dealer dealer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 200)
    private String companyName;
    private String taxId;
    private String businessRegNo;
    @Column(length = 100)
    private String city;
    /** Legacy single address — kept in sync with {@code addresses[0]}. */
    @Column(length = 500)
    private String address;
    /** Salon addresses — seeded onto {@code Dealer.addresses} on approval. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "addresses", columnDefinition = "jsonb")
    private List<String> addresses;
    @Column(length = 300)
    private String website;
    /** Public salon email (buyer-facing) — seeded onto {@code Dealer.email} on approval. */
    @Column(name = "email", length = 255)
    private String contactEmail;
    /** One-line activity subtitle, seeded onto {@code Dealer.tagline} on approval. */
    @Column(length = 80)
    private String tagline;
    @Column(length = 150)
    private String contactPersonName;
    /** Public salon contact number (buyer-facing) — distinct from the applicant's own
     * verified account phone. Seeded onto {@code Dealer.phone} on approval. */
    @Column(length = 30)
    private String phone;
    /** Salon WhatsApp (buyer-facing), stored E.164 (+994XXXXXXXXX). */
    @Column(length = 20)
    private String whatsapp;
    @Column(columnDefinition = "TEXT")
    private String notes;

    /** Salon opening hours, free text — seeded onto {@code Dealer.workingHours} on approval. */
    @Column(name = "working_hours", columnDefinition = "TEXT")
    private String workingHours;
    /** Brand logo URL — seeded onto {@code Dealer.logoUrl} on approval. */
    @Column(name = "logo_url", length = 500)
    private String logoUrl;
    /** Cover photos — seeded onto {@code Dealer.coverPhotoUrls} (first mirrors {@code coverPhotoUrl}). */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "cover_photo_urls", columnDefinition = "jsonb")
    private List<String> coverPhotoUrls;

    /** "Əlavə xidmətlər" toggles — seeded onto the matching {@code Dealer.offers*} flags. */
    @Column(name = "offers_financing", nullable = false)
    private boolean offersFinancing = false;
    @Column(name = "offers_trade_in", nullable = false)
    private boolean offersTradeIn = false;
    @Column(name = "offers_warranty", nullable = false)
    private boolean offersWarranty = false;
    @Column(name = "offers_test_drive", nullable = false)
    private boolean offersTestDrive = false;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> makes;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> documents;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DealerBusinessType businessType = DealerBusinessType.SHOWROOM;

    /** Applicant asked to be an official representative for the submitted makes. */
    @Column(name = "official_requested", nullable = false)
    private boolean officialRequested = false;

    /** Optional physical location. Does not gate the Salon listing chip. */
    @Column(name = "operates_salon", nullable = false)
    private boolean operatesSalon = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BusinessApplicationStatus status = BusinessApplicationStatus.PENDING;

    @Column(columnDefinition = "TEXT")
    private String reviewNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;
    private LocalDateTime reviewedAt;

    @CreatedDate @Column(updatable = false)
    private LocalDateTime createdAt;
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
