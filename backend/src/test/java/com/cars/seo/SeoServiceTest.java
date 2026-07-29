package com.cars.seo;

import com.cars.seo.dto.SeoLandingEntry;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.dto.VehicleMakeResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Regression coverage for the footer "popular makes" ordering bug: the list was sorted by raw
 * local listing count, so a household-name brand with fewer (but real) listings could be
 * outranked by an obscure make, and "LADA" vs the catalog's "LADA (VAZ)" never matched at all.
 */
class SeoServiceTest {

    private VehicleCatalogService vehicleCatalogService;
    private SeoService seoService;

    @BeforeEach
    void setUp() {
        vehicleCatalogService = mock(VehicleCatalogService.class);
        seoService = new SeoService(null, null, vehicleCatalogService);
    }

    private static SeoLandingEntry entry(String name, long count) {
        return SeoLandingEntry.make(name, name.toLowerCase(), "/elanlar/marka/" + name.toLowerCase(), count, LocalDateTime.now());
    }

    private static VehicleMakeResponse popular(String name) {
        return VehicleMakeResponse.builder().id(name).name(name).popular(true).build();
    }

    @Test
    void rankByCatalogPopularity_ordersByCuratedRankNotListingCount() {
        when(vehicleCatalogService.popularMakes()).thenReturn(List.of(
                popular("Mercedes"), popular("Hyundai"), popular("LADA (VAZ)")
        ));

        // Local listing counts would put LADA first if we sorted by count — the catalog's
        // curated priority order must win instead.
        List<SeoLandingEntry> makes = List.of(entry("LADA", 500), entry("Hyundai", 10), entry("Mercedes", 1));

        List<SeoLandingEntry> ranked = seoService.rankByCatalogPopularity(makes);

        assertEquals(List.of("Mercedes", "Hyundai", "LADA"), ranked.stream().map(SeoLandingEntry::name).toList());
    }

    @Test
    void rankByCatalogPopularity_fuzzyMatchesParentheticalSuffix() {
        when(vehicleCatalogService.popularMakes()).thenReturn(List.of(popular("LADA (VAZ)")));

        List<SeoLandingEntry> ranked = seoService.rankByCatalogPopularity(List.of(entry("Other", 100), entry("LADA", 1)));

        assertEquals("LADA", ranked.getFirst().name());
    }

    @Test
    void rankByCatalogPopularity_unrankedMakesKeepRelativeOrderAtEnd() {
        when(vehicleCatalogService.popularMakes()).thenReturn(List.of(popular("Toyota")));

        List<SeoLandingEntry> makes = List.of(entry("Renault", 5), entry("Toyota", 1), entry("Kia", 3));

        List<SeoLandingEntry> ranked = seoService.rankByCatalogPopularity(makes);

        assertEquals(List.of("Toyota", "Renault", "Kia"), ranked.stream().map(SeoLandingEntry::name).toList());
    }

    @Test
    void normalizeMakeKey_stripsParentheticalsAndCase() {
        assertEquals("lada", SeoService.normalizeMakeKey("LADA (VAZ)"));
        assertEquals("landrover", SeoService.normalizeMakeKey("Land Rover"));
        assertEquals("", SeoService.normalizeMakeKey(null));
    }
}
