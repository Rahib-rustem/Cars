package com.cars.seo.dto;

import java.time.LocalDateTime;

public record SeoLandingEntry(
        String name,
        String slug,
        String path,
        long count,
        LocalDateTime lastModified,
        String makeName,
        String makeSlug,
        String modelName,
        String modelSlug
) {
    public static SeoLandingEntry make(String name, String slug, String path, long count, LocalDateTime lastModified) {
        return new SeoLandingEntry(name, slug, path, count, lastModified, name, slug, null, null);
    }

    public static SeoLandingEntry model(
            String makeName, String makeSlug, String modelName, String modelSlug,
            String path, long count, LocalDateTime lastModified
    ) {
        return new SeoLandingEntry(
                makeName + " " + modelName,
                makeSlug + "/" + modelSlug,
                path,
                count,
                lastModified,
                makeName,
                makeSlug,
                modelName,
                modelSlug
        );
    }

    public static SeoLandingEntry city(String name, String slug, String path, long count, LocalDateTime lastModified) {
        return new SeoLandingEntry(name, slug, path, count, lastModified, null, null, null, null);
    }
}
