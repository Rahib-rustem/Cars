package com.cars.vehicle;

import org.junit.jupiter.api.Test;

import java.time.Year;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** K6: a generation without years must not show up for every year. */
class VehicleGenerationYearsTest {

    private static final int NOW = Year.now().getValue();

    private static VehicleGenerationEntry gen(String id, Integer from, Integer to, String label) {
        VehicleGenerationEntry g = new VehicleGenerationEntry();
        g.setId(id);
        g.setName(id);
        g.setYearFrom(from);
        g.setYearTo(to);
        g.setYearsLabel(label);
        return g;
    }

    private static List<String> ids(List<VehicleGenerationEntry> gens) {
        return gens.stream().map(VehicleGenerationEntry::getId).toList();
    }

    @Test
    void undatedGeneration_isNotOfferedForAYear_whenOthersAreDated() {
        // BMW 5-series group: a member's E12 came over without any years.
        var e12 = gen("E12", null, null, null);
        var g30 = gen("G30", 2016, 2023, "2016 – 2023");
        assertEquals(List.of("G30"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(e12, g30), 2019)));
    }

    @Test
    void modelWithNoDatesAtAll_keepsEveryGeneration() {
        var a = gen("a", null, null, null);
        var b = gen("b", null, null, "");
        assertEquals(List.of("a", "b"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(a, b), 2019)));
    }

    @Test
    void noYearFilter_returnsEverything() {
        var a = gen("a", null, null, null);
        var b = gen("b", 2000, 2005, "2000 – 2005");
        assertEquals(2, VehicleCatalogService.filterGenerationsByYear(List.of(a, b), null).size());
    }

    @Test
    void emptyYearColumns_fallBackToLabel() {
        // 158 DB rows have years_label but NULL year_from/year_to.
        var f3x = gen("F3x", null, null, "2011 – 2016");
        var e90 = gen("E90", null, null, "2005 – 2010");
        assertEquals(List.of("F3x"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(f3x, e90), 2012)));
        assertEquals(List.of(2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005),
                VehicleCatalogService.computeYears(List.of(f3x, e90)));
    }

    @Test
    void inProductionLabel_runsToCurrentYear_notTheFetchYear() {
        var current = gen("cur", 2020, 2024, "2020 – i.z.");
        assertArrayEquals(new Integer[]{2020, Math.max(2024, NOW)}, VehicleCatalogService.effectiveYears(current, NOW));
        assertTrue(VehicleCatalogService.computeYears(List.of(current)).contains(NOW));
    }

    @Test
    void startYearOnly_isOpenEnded() {
        var g = gen("g", 2022, null, null);
        assertArrayEquals(new Integer[]{2022, NOW}, VehicleCatalogService.effectiveYears(g, NOW));
    }

    @Test
    void yearInRange_edges() {
        assertFalse(VehicleCatalogService.yearInRange(2019, null, null));
        assertTrue(VehicleCatalogService.yearInRange(2005, 2005, 2010));
        assertTrue(VehicleCatalogService.yearInRange(2010, 2005, 2010));
        assertFalse(VehicleCatalogService.yearInRange(2011, 2005, 2010));
        assertTrue(VehicleCatalogService.yearInRange(1990, null, 2000));
        assertFalse(VehicleCatalogService.yearInRange(1999, 2000, null));
    }

    @Test
    void closedRange_isUnchanged() {
        var g = gen("g", 2014, 2018, "2014 – 2018");
        assertArrayEquals(new Integer[]{2014, 2018}, VehicleCatalogService.effectiveYears(g, NOW));
    }
}
