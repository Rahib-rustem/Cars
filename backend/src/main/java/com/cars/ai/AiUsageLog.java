package com.cars.ai;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_usage_log")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiUsageLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String service;

    @Column(nullable = false, length = 50)
    private String feature;

    @Column(name = "user_id")
    private Long userId;

    private Integer tokensUsed;

    @Column(precision = 10, scale = 6)
    private BigDecimal costUsd;

    @Column(nullable = false)
    @Builder.Default
    private boolean success = true;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
