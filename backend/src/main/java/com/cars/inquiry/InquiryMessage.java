package com.cars.inquiry;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "inquiry_messages")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InquiryMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "inquiry_id", nullable = false)
    private Inquiry inquiry;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private InquirySender sender;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "mobile_submission_key", length = 64)
    private String mobileSubmissionKey;

    @Column(name = "mobile_submission_user_id")
    private Long mobileSubmissionUserId;

    /** Who wrote it (V119) — on a salon's side, which team member answered. */
    @Column(name = "sent_by_user_id")
    private Long sentByUserId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sent_by_user_id", insertable = false, updatable = false)
    private com.cars.user.User sentBy;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
