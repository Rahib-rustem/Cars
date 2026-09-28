package com.cars.seo.dto;

import java.util.List;

public record SeoLandingsResponse(
        List<SeoLandingEntry> makes,
        List<SeoLandingEntry> models,
        List<SeoLandingEntry> cities,
        List<SeoLandingEntry> years,
        /** City × make × model combos with real listings — sitemap-only, deliberately excluded
         * from {@code SeoHubsResponse} (getPopularHubs) the same way years already are. */
        List<SeoLandingEntry> cityModels
) {}
