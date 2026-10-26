package com.cars.media;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** One uploaded object, its owner and state — see V110 and {@link MediaUploadRegistry}. */
@Entity
@Table(name = "media_uploads")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MediaUpload {

    public enum Status { PENDING, CONFIRMED, ATTACHED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Relative key without the "uploads/" prefix, e.g. {@code 42/photos/<id>.jpg}. */
    @Column(name = "storage_key", nullable = false, unique = true, length = 300)
    private String storageKey;

    @Column(name = "owner_user_id")
    private Long ownerUserId;

    @Column(name = "draft_id", length = 36)
    private String draftId;

    @Column(name = "media_type", nullable = false, length = 16)
    private String mediaType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Status status;

    @Column(name = "car_id")
    private Long carId;

    private Integer width;
    private Integer height;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "attached_at")
    private LocalDateTime attachedAt;
}
