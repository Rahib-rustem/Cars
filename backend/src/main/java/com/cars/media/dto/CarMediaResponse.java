package com.cars.media.dto;

import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class CarMediaResponse {
    private Long id;
    private String url;
    private String s3Key;
    private MediaType mediaType;
    private boolean isPrimary;
    private Integer displayOrder;
    private Long fileSizeBytes;
    private String contentType;
    private Long carId;
    private LocalDateTime createdAt;

    public static CarMediaResponse from(CarMedia media) {
        return CarMediaResponse.builder()
                .id(media.getId())
                .url(media.getUrl())
                .s3Key(media.getS3Key())
                .mediaType(media.getMediaType())
                .isPrimary(media.isPrimary())
                .displayOrder(media.getDisplayOrder())
                .fileSizeBytes(media.getFileSizeBytes())
                .contentType(media.getContentType())
                .carId(media.getCar() != null ? media.getCar().getId() : null)
                .createdAt(media.getCreatedAt())
                .build();
    }
}
