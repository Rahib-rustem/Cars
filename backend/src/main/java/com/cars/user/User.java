package com.cars.user;

import com.cars.dealer.Dealer;
import com.cars.inquiry.Inquiry;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "users")
@EntityListeners(AuditingEntityListener.class)
// Batches lazy User proxy loads (e.g. Car.owner across a page of search/listing results)
// into one IN-clause query instead of one query per row — see Car.java's owner field.
@org.hibernate.annotations.BatchSize(size = 48)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String phone;

    /** Set once the user links Telegram (shares contact via the bot) — OTP prefers this
     * channel when present, falling back to SMS otherwise. See docs/TELEGRAM.md. */
    @Column(name = "telegram_chat_id", length = 64, unique = true)
    private String telegramChatId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = true;

    @Column(nullable = false)
    @Builder.Default
    private Boolean phoneVerified = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean emailVerified = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean disabled = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "listing_trust", nullable = false, length = 20)
    @Builder.Default
    private ListingTrust listingTrust = ListingTrust.UNTRUSTED;

    private LocalDateTime listingTrustUpdatedAt;

    /** Set by "log out of all devices": access tokens issued at or before it are rejected. */
    @Column(name = "sessions_revoked_at")
    private LocalDateTime sessionsRevokedAt;

    @Column(name = "listing_trust_updated_by")
    private Long listingTrustUpdatedBy;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, optional = true)
    private Dealer dealer;

    @OneToMany(mappedBy = "buyer", cascade = CascadeType.ALL)
    private List<Inquiry> inquiries;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
