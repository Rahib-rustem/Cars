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
        String modelSlug,
        Integer year,
        String cityName,
        String citySlug
) {
    public static SeoLandingEntry make(String name, String slug, String path, long count, LocalDateTime lastModified) {
        return new SeoLandingEntry(name, slug, path, count, lastModified, name, slug, null, null, null, null, null);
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
                modelSlug,
                null,
                null,
                null
        );
    }

    public static SeoLandingEntry year(
            String makeName, String makeSlug, String modelName, String modelSlug, Integer year,
            String path, long count, LocalDateTime lastModified
    ) {
        return new SeoLandingEntry(
                makeName + " " + modelName + " " + year,
                makeSlug + "/" + modelSlug + "/" + year,
                path,
                count,
                lastModified,
                makeName,
                makeSlug,
                modelName,
                modelSlug,
                year,
                null,
                null
        );
    }

    public static SeoLandingEntry city(String name, String slug, String path, long count, LocalDateTime lastModified) {
        return new SeoLandingEntry(name, slug, path, count, lastModified, null, null, null, null, null, name, slug);
    }

    /** City × make × model intersection — the long-tail combo large classifieds rank well on
     * (e.g. "Chevrolet Equinox Bakıda") that plain make/model or city hubs can't cover. */
    public static SeoLandingEntry cityModel(
            String cityName, String citySlug,
            String makeName, String makeSlug, String modelName, String modelSlug,
            String path, long count, LocalDateTime lastModified
    ) {
        return new SeoLandingEntry(
                cityName + " " + makeName + " " + modelName,
                citySlug + "/" + makeSlug + "/" + modelSlug,
                path,
                count,
                lastModified,
                makeName,
                makeSlug,
                modelName,
                modelSlug,
                null,
                cityName,
                citySlug
        );
    }
}
