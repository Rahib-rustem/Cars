package com.cars.content.dto;

import lombok.Builder;

import java.time.LocalDateTime;

@Builder
public record ContentSitemapEntry(
        String pageId,
        String locale,
        String path,
        LocalDateTime updatedAt
) {}
