package com.cars.content.dto;

import com.cars.content.ContentPage;
import com.cars.content.ContentPageStatus;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record ContentPageResponse(
        Long id,
        String pageId,
        String locale,
        ContentPageStatus status,
        JsonNode content,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime publishedAt,
        Long updatedById,
        String updatedByEmail
) {
    public static ContentPageResponse from(ContentPage page) {
        return ContentPageResponse.builder()
                .id(page.getId())
                .pageId(page.getPageId())
                .locale(page.getLocale())
                .status(page.getStatus())
                .content(page.getContentJson())
                .createdAt(page.getCreatedAt())
                .updatedAt(page.getUpdatedAt())
                .publishedAt(page.getPublishedAt())
                .updatedById(page.getUpdatedBy() != null ? page.getUpdatedBy().getId() : null)
                .updatedByEmail(page.getUpdatedBy() != null ? page.getUpdatedBy().getEmail() : null)
                .build();
    }
}
