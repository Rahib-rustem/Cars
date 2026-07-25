package com.cars.seo.dto;

import java.util.List;

/** Compact popular hubs for footer / home SEO mesh. */
public record SeoHubsResponse(
        List<SeoLandingEntry> popularMakes,
        List<SeoLandingEntry> popularModels,
        List<SeoLandingEntry> popularCities
) {}
