package com.cars.seo;

import com.cars.seo.dto.SeoLandingsResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SitemapResponse {
    private List<SitemapEntryDto> cars;
    private List<SitemapEntryDto> dealers;
    private SeoLandingsResponse landings;
}
