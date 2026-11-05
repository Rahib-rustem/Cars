package com.cars.seo;

import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.common.SlugService;
import com.cars.seo.dto.SeoLandingEntry;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.dto.VehicleMakeResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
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

    /**
     * The make → model mesh must stay cheap: it exists precisely so hub pages stop
     * pulling every make, model and city just to list one make's models.
     */
    @Test
    void getModelsForMake_usesScopedQueryAndSkipsFullLandingAggregation() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);

        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW", "Mercedes"));
        when(carRepository.findModelLandingStatsByMake("Mercedes", CarStatus.ACTIVE)).thenReturn(List.of(
                new Object[]{"C 220", 3L, LocalDateTime.now()},
                new Object[]{"E 320", 1L, LocalDateTime.now()}
        ));

        List<SeoLandingEntry> models = service.getModelsForMake("mercedes");

        assertEquals(
                List.of("/elanlar/marka/mercedes/c-220", "/elanlar/marka/mercedes/e-320"),
                models.stream().map(SeoLandingEntry::path).toList()
        );
        assertEquals("Mercedes", models.getFirst().makeName());
        assertEquals(3L, models.getFirst().count());

        verify(carRepository, never()).findMakeLandingStats(any());
        verify(carRepository, never()).findModelLandingStats(any());
        verify(carRepository, never()).findCityLandingStats(any());
    }

    @Test
    void getModelsForMake_unknownOrBlankSlugReturnsEmpty() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW"));

        assertEquals(List.of(), service.getModelsForMake("mercedes"));
        assertEquals(List.of(), service.getModelsForMake(" "));
        assertEquals(List.of(), service.getModelsForMake(null));
    }

    /**
     * The model → year mesh must stay just as cheap as the make → model one: scoped queries
     * only, never the full landing aggregation.
     */
    @Test
    void getYearsForModel_usesScopedQueriesAndSkipsFullLandingAggregation() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);

        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW", "Mercedes"));
        when(carRepository.findModelLandingStatsByMake("Mercedes", CarStatus.ACTIVE)).thenReturn(List.of(
                new Object[]{"C 220", 3L, LocalDateTime.now()},
                new Object[]{"E 320", 1L, LocalDateTime.now()}
        ));
        when(carRepository.findYearLandingStatsByMakeAndModel("Mercedes", "C 220", CarStatus.ACTIVE)).thenReturn(List.of(
                new Object[]{2020, 5L, LocalDateTime.now()},
                new Object[]{2018, 2L, LocalDateTime.now()}
        ));

        List<SeoLandingEntry> years = service.getYearsForModel("mercedes", "c-220");

        assertEquals(
                List.of("/elanlar/marka/mercedes/c-220/2020", "/elanlar/marka/mercedes/c-220/2018"),
                years.stream().map(SeoLandingEntry::path).toList()
        );
        assertEquals("Mercedes", years.getFirst().makeName());
        assertEquals("C 220", years.getFirst().modelName());
        assertEquals(2020, years.getFirst().year());
        assertEquals(5L, years.getFirst().count());

        verify(carRepository, never()).findMakeLandingStats(any());
        verify(carRepository, never()).findModelLandingStats(any());
        verify(carRepository, never()).findCityLandingStats(any());
        verify(carRepository, never()).findYearLandingStats(any());
    }

    @Test
    void getYearsForModel_unknownMakeOrModelReturnsEmpty() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW"));
        when(carRepository.findModelLandingStatsByMake("BMW", CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{"320", 3L, LocalDateTime.now()}
        ));

        assertEquals(List.of(), service.getYearsForModel("mercedes", "c-220"));
        assertEquals(List.of(), service.getYearsForModel("bmw", "unknown-model"));
        assertEquals(List.of(), service.getYearsForModel(null, "320"));
    }

    @Test
    void resolveYearHub_matchesExactYearFromTheMesh() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW"));
        when(carRepository.findModelLandingStatsByMake("BMW", CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{"320", 3L, LocalDateTime.now()}
        ));
        when(carRepository.findYearLandingStatsByMakeAndModel("BMW", "320", CarStatus.ACTIVE)).thenReturn(List.of(
                new Object[]{2009, 17L, LocalDateTime.now()},
                new Object[]{2010, 4L, LocalDateTime.now()}
        ));

        assertEquals(2009, service.resolveYearHub("bmw", "320", "2009").orElseThrow().year());
        assertEquals(17L, service.resolveYearHub("bmw", "320", "2009").orElseThrow().count());
    }

    @Test
    void resolveYearHub_nonNumericOrUnmatchedYearIsEmpty() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("BMW"));
        when(carRepository.findModelLandingStatsByMake("BMW", CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{"320", 3L, LocalDateTime.now()}
        ));
        when(carRepository.findYearLandingStatsByMakeAndModel("BMW", "320", CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{2009, 17L, LocalDateTime.now()}
        ));

        assertEquals(Optional.empty(), service.resolveYearHub("bmw", "320", "not-a-year"));
        assertEquals(Optional.empty(), service.resolveYearHub("bmw", "320", "1999"));
        assertEquals(Optional.empty(), service.resolveYearHub("bmw", "320", null));
    }

    @Test
    void resolveCityModelHub_matchesRealCombo() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findCityLandingStats(CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{"Bakı", 40L, LocalDateTime.now()}
        ));
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("Chevrolet"));
        when(carRepository.findModelLandingStatsByLocationAndMake("Bakı", "Chevrolet", CarStatus.ACTIVE))
                .thenReturn(List.<Object[]>of(new Object[]{"Equinox", 6L, LocalDateTime.now()}));

        SeoLandingEntry hub = service.resolveCityModelHub("baki", "chevrolet", "equinox").orElseThrow();

        assertEquals("Bakı", hub.cityName());
        assertEquals("Chevrolet", hub.makeName());
        assertEquals("Equinox", hub.modelName());
        assertEquals(6L, hub.count());
        assertEquals("/elanlar/sheher/baki/marka/chevrolet/equinox", hub.path());
    }

    @Test
    void resolveCityModelHub_unknownCityMakeOrModelIsEmpty() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        when(carRepository.findCityLandingStats(CarStatus.ACTIVE)).thenReturn(List.<Object[]>of(
                new Object[]{"Bakı", 40L, LocalDateTime.now()}
        ));
        when(carRepository.findDistinctMakes(CarStatus.ACTIVE)).thenReturn(List.of("Chevrolet"));
        when(carRepository.findModelLandingStatsByLocationAndMake("Bakı", "Chevrolet", CarStatus.ACTIVE))
                .thenReturn(List.<Object[]>of(new Object[]{"Equinox", 6L, LocalDateTime.now()}));

        // Unknown city — never even looks up the make/model.
        assertEquals(Optional.empty(), service.resolveCityModelHub("gence-typo", "chevrolet", "equinox"));
        // Known city, unknown make.
        assertEquals(Optional.empty(), service.resolveCityModelHub("baki", "bmw", "equinox"));
        // Known city + make, but that model has no listings there.
        assertEquals(Optional.empty(), service.resolveCityModelHub("baki", "chevrolet", "tahoe"));
    }

    /**
     * Regression (2026-10-19): native sitemap query returns COALESCE(updated_at, created_at) as
     * java.sql.Timestamp; a blind cast threw on every request and emptied the listings sitemap.
     */
    @Test
    void getSitemapEntries_acceptsNativeTimestampRows() {
        CarRepository carRepository = mock(CarRepository.class);
        SeoService service = new SeoService(carRepository, new SlugService(null, null), vehicleCatalogService);
        LocalDateTime when = LocalDateTime.of(2026, 9, 26, 12, 15, 36);
        when(carRepository.findSitemapEntriesExcludingOrder()).thenReturn(List.<Object[]>of(
                new Object[]{"1-li-auto-l7-2024", java.sql.Timestamp.valueOf(when), "https://cdn/x.jpg"},
                new Object[]{"5-hyundai-i30-2014", when, null}
        ));

        var sitemap = service.getSitemapEntries();

        assertEquals(List.of("/elanlar/1-li-auto-l7-2024", "/elanlar/5-hyundai-i30-2014"),
                sitemap.getCars().stream().map(e -> e.getPath()).toList());
        assertEquals(when, sitemap.getCars().getFirst().getLastModified());
    }

    @Test
    void asLocalDateTime_handlesEveryDriverTimestampShape() {
        LocalDateTime t = LocalDateTime.of(2026, 10, 19, 15, 0);
        assertEquals(t, SeoService.asLocalDateTime(t));
        assertEquals(t, SeoService.asLocalDateTime(java.sql.Timestamp.valueOf(t)));
        assertEquals(t, SeoService.asLocalDateTime(t.atOffset(java.time.ZoneOffset.UTC)));
        assertEquals(t, SeoService.asLocalDateTime(t.toInstant(java.time.ZoneOffset.UTC)));
        assertEquals(null, SeoService.asLocalDateTime(null));
    }
}
