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

    // V108 — the source's posting form lists a generation under years outside its production range:
    // Palisade (live, 2026-10-24): 2018 → I (2018–2022), I Restyle (2022–2026), I Restyle 2 (2024–2026);
    // 2023 → only the two restyles. The catalog offers exactly what the source offers.
    private static VehicleGenerationEntry offered(String id, Integer from, Integer to, String label, List<Integer> years) {
        var g = gen(id, from, to, label);
        g.setOfferedYears(years);
        return g;
    }

    @Test
    void offeredYears_decideTheYearFilter_notTheProductionRange() {
        var i = offered("I", 2018, 2022, "2018 – 2022", List.of(2018, 2019, 2020, 2021, 2022));
        var r1 = offered("R1", 2022, 2026, "2022 – 2026", List.of(2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026));
        var r2 = offered("R2", 2024, 2026, "2024 – 2026", List.of(2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026));
        assertEquals(List.of("I", "R1", "R2"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(i, r1, r2), 2018)));
        assertEquals(List.of("R1", "R2"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(i, r1, r2), 2023)));
        assertEquals(List.of(), ids(VehicleCatalogService.filterGenerationsByYear(List.of(i, r1, r2), 2017)));
    }

    @Test
    void offeredYears_formTheModelsYearList() {
        var i = offered("I", 2018, 2022, "2018 – 2022", List.of(2019, 2018));
        var r = offered("R", 2022, 2026, "2022 – 2026", List.of(2026, 2025));
        assertEquals(List.of(2026, 2025, 2019, 2018), VehicleCatalogService.computeYears(List.of(i, r)));
    }

    @Test
    void withoutOfferedYears_theProductionRangeStillApplies() {
        var withYears = offered("new", 2024, 2026, "2024 – 2026", List.of(2026));
        var plain = gen("old", 2010, 2015, "2010 – 2015");
        assertEquals(List.of("old"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(withYears, plain), 2012)));
        // an empty list means "unknown", not "never offered" — the range decides
        var empty = offered("empty", 2010, 2015, "2010 – 2015", List.of());
        assertEquals(List.of("empty"), ids(VehicleCatalogService.filterGenerationsByYear(List.of(empty), 2012)));
    }

    @Test
    void modificationOfferedYears_limitItToThoseYears_withoutThemEveryYear() {
        var only2024 = new VehicleModificationEntry();
        only2024.setId("only2024");
        only2024.setOfferedYears(List.of(2024));
        var always = new VehicleModificationEntry();
        always.setId("always");
        var ids = (java.util.function.Function<List<VehicleModificationEntry>, List<String>>)
                l -> l.stream().map(VehicleModificationEntry::getId).toList();
        assertEquals(List.of("only2024", "always"),
                ids.apply(VehicleCatalogService.filterModsByOfferedYear(List.of(only2024, always), 2024)));
        assertEquals(List.of("always"),
                ids.apply(VehicleCatalogService.filterModsByOfferedYear(List.of(only2024, always), 2023)));
        assertEquals(2, VehicleCatalogService.filterModsByOfferedYear(List.of(only2024, always), null).size());
    }

    @Test
    void seatsOptions_listEverySourceChoice_elseTheSingleValue() {
        var m = new VehicleModificationEntry();
        m.setSeats(7);
        m.setSeatsOptions(List.of(8, 7));
        assertEquals(List.of(7, 8), VehicleCatalogService.seatsOptions(m));
        var single = new VehicleModificationEntry();
        single.setSeats(5);
        assertEquals(List.of(5), VehicleCatalogService.seatsOptions(single));
        assertEquals(List.of(), VehicleCatalogService.seatsOptions(new VehicleModificationEntry()));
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

    private static VehicleModificationEntry mod(String gen, String body, Integer... years) {
        VehicleModificationEntry m = new VehicleModificationEntry();
        m.setId(gen + "-" + body);
        m.setGenerationId(gen);
        m.setCategoryId(body);
        m.setOfferedYears(years.length == 0 ? null : List.of(years));
        return m;
    }

    @Test
    void generationStep_listsOnlyGenerationsWithTheChosenBody_inThatYear() {
        // Range Rover 1972 + 3 qapı: the source offers only I (LH); II has no 3-door body that year.
        var i = gen("I", 1970, 1996, "1970 – 1996");
        var ii = gen("II", 1994, 2002, "1994 – 2002");
        var bare = gen("bare", 1970, 1996, "1970 – 1996"); // no modifications at all — kept
        var mods = List.of(mod("I", "3d", 1972), mod("I", "5d", 1972), mod("II", "5d", 1972), mod("II", "3d", 1995));
        var gens = List.of(i, ii, bare);
        assertEquals(List.of("I", "bare"), ids(VehicleCatalogService.filterGenerationsByCategory(gens, mods, 1972, "3d", null)));
        assertEquals(List.of("I", "II", "bare"), ids(VehicleCatalogService.filterGenerationsByCategory(gens, mods, 1972, "5d", null)));
        assertEquals(List.of("II", "bare"), ids(VehicleCatalogService.filterGenerationsByCategory(gens, mods, 1995, "3d", null)));
        // no body chosen yet → unchanged
        assertEquals(List.of("I", "II", "bare"), ids(VehicleCatalogService.filterGenerationsByCategory(gens, mods, 1972, null, null)));
    }

    @Test
    void generationLabel_followsTheChosenBody_whenTheSourceLabelsItDifferently() {
        // LADA 4x4 I Restaylinq: 3-door (68) "1995 – 2019", 5-door (21) "1991 – 2019".
        var g = gen("44", 1995, 2019, "1995 – 2019");
        g.setYearsLabelByCategory(java.util.Map.of("21", "1991 – 2019"));
        assertEquals("1991 – 2019", VehicleCatalogService.yearsLabelFor(g, "21"));
        assertEquals("1995 – 2019", VehicleCatalogService.yearsLabelFor(g, "68"));
        assertEquals("1995 – 2019", VehicleCatalogService.yearsLabelFor(g, null)); // no body chosen yet
        assertEquals("1995 – 2019", VehicleCatalogService.yearsLabelFor(gen("x", 1995, 2019, "1995 – 2019"), "21"));
    }

    @Test
    void generationName_followsTheChosenBody_whenTheSourceNamesItDifferently() {
        // Kia K3 gen 45: sedan (1) "II (China Market)", 5-door hatchback (2) "II (BD)".
        var g = gen("45", 2019, 2022, "2019 – 2022");
        g.setName("II (China Market)");
        g.setNameByCategory(java.util.Map.of("2", "II (BD)"));
        assertEquals("II (BD)", VehicleCatalogService.nameFor(g, "2"));
        assertEquals("II (China Market)", VehicleCatalogService.nameFor(g, "1"));
        assertEquals("II (China Market)", VehicleCatalogService.nameFor(g, null)); // no body chosen yet
        var blank = gen("45", 2019, 2022, "2019 – 2022");
        blank.setNameByCategory(java.util.Map.of("2", " "));
        assertEquals("45", VehicleCatalogService.nameFor(blank, "2")); // blank override never wins
        assertEquals("45", VehicleCatalogService.nameFor(gen("45", 2019, 2022, "2019 – 2022"), "2"));
    }
}
