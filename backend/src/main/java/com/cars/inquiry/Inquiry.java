package com.cars.inquiry;

import com.cars.car.Car;
import com.cars.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "inquiries")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Inquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Last message preview for list UIs. */
    @Column(nullable = false, length = 2000)
    private String message;

    @Column(nullable = false)
    private String contactName;

    @Column(nullable = false)
    private String contactEmail;

    private String contactPhone;

    /** Unread for the seller (last message from buyer). */
    @Column(nullable = false)
    @Builder.Default
    private boolean read = false;

    /** Mirror of `read` for the buyer side — unread for the buyer (last message from seller). */
    @Column(name = "buyer_read", nullable = false)
    @Builder.Default
    private boolean buyerRead = true;

    @Column(name = "last_message_at")
    private LocalDateTime lastMessageAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "last_sender", length = 16)
    private InquirySender lastSender;

    /** Dealer's pipeline stage (V118) — never in a buyer-facing response. */
    @Enumerated(EnumType.STRING)
    @Column(name = "dealer_status", nullable = false, length = 20)
    @Builder.Default
    private InquiryDealerStatus dealerStatus = InquiryDealerStatus.NEW;

    /** Dealer's private note (≤ 2000) — never in a buyer-facing response. */
    @Column(name = "dealer_note", length = 2000)
    private String dealerNote;

    @Column(name = "dealer_status_changed_at")
    private LocalDateTime dealerStatusChangedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "car_id", nullable = false)
    private Car car;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id")
    private User buyer;

    @OneToMany(mappedBy = "inquiry", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC, id ASC")
    @Builder.Default
    private List<InquiryMessage> messages = new ArrayList<>();

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
