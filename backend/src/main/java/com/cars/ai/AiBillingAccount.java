package com.cars.ai;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "ai_billing_accounts")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiBillingAccount {

    @Id
    @Column(length = 40)
    private String provider;

    @Column(nullable = false, length = 100)
    private String displayName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private AiBillingStatus status = AiBillingStatus.UNKNOWN;

    private LocalDateTime lastPaymentAt;
    private LocalDateTime nextPaymentAt;

    @Column(length = 500)
    private String billingPortalUrl;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    private Long updatedBy;
}
