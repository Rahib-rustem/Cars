package com.cars.seo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SitemapEntryDto {
    private String path;
    private LocalDateTime lastModified;
    /** Primary listing image URL when available (Google image sitemap). */
    private String imageUrl;
}
