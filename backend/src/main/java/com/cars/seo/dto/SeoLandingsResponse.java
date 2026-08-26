package com.cars.seo.dto;

import java.util.List;

public record SeoLandingsResponse(
        List<SeoLandingEntry> makes,
        List<SeoLandingEntry> models,
        List<SeoLandingEntry> cities,
        List<SeoLandingEntry> years
) {}
