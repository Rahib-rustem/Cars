package com.cars.ai;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ai_moderation_events")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiModerationEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long carId;
    private Long userId;

    /** Which admin made this call — only ever set on stage=ADMIN rows (AI-stage events have
     * no human actor). Null on rows written before this column existed. */
    private Long adminUserId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ModerationStage stage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ModerationDecision decision;

    @Column(length = 40)
    private String provider;

    private Integer tokensIn;
    private Integer tokensOut;

    @Column(precision = 10, scale = 6)
    private BigDecimal costUsd;

    private Integer latencyMs;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String reasonCodes;

    @Column(columnDefinition = "TEXT")
    private String message;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String rawJson;

    @CreatedDate
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
