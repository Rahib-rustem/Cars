package com.cars.content.dto;

import com.cars.content.ContentPageRevision;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record ContentPageRevisionResponse(
        Long id,
        Long contentPageId,
        JsonNode content,
        String revisionNote,
        LocalDateTime createdAt,
        Long createdById,
        String createdByEmail
) {
    public static ContentPageRevisionResponse from(ContentPageRevision revision) {
        return ContentPageRevisionResponse.builder()
                .id(revision.getId())
                .contentPageId(revision.getContentPage().getId())
                .content(revision.getContentJson())
                .revisionNote(revision.getRevisionNote())
                .createdAt(revision.getCreatedAt())
                .createdById(revision.getCreatedBy() != null ? revision.getCreatedBy().getId() : null)
                .createdByEmail(revision.getCreatedBy() != null ? revision.getCreatedBy().getEmail() : null)
                .build();
    }
}
