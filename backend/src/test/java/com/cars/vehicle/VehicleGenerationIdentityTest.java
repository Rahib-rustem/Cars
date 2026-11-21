package com.cars.vehicle;

import com.cars.vehicle.catalog.VehicleGeneration;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** K2: one source generation id shared by two generations of a model. */
class VehicleGenerationIdentityTest {

    private static VehicleGenerationEntry gen(String id, String name, Integer from, String... modIds) {
        VehicleGenerationEntry g = new VehicleGenerationEntry();
        g.setId(id);
        g.setName(name);
        g.setYearFrom(from);
        VehicleGenerationCategoryEntry c = new VehicleGenerationCategoryEntry();
        List<VehicleModificationEntry> mods = new ArrayList<>();
        for (String m : modIds) {
            VehicleModificationEntry e = new VehicleModificationEntry();
            e.setId(m);
            e.setGenerationId(id);
            mods.add(e);
        }
        c.setModifications(mods);
        g.setCategories(List.of(c));
        return g;
    }

    private static VehicleModelGenerationsEntry model(VehicleGenerationEntry... gens) {
        VehicleModelGenerationsEntry m = new VehicleModelGenerationsEntry();
        m.setGenerations(new ArrayList<>(List.of(gens)));
        return m;
    }

    @Test
    void secondGenerationWithTheSameId_getsItsOwnId_andItsModsFollow() {
        var china = gen("32", "I (China Market)", 2014, "a");
        var global = gen("32", "I", 2024, "b", "c");
        VehicleCatalogService.disambiguateDuplicateGenerationIds(model(china, global));

        assertEquals("32", china.getId());                       // existing listings keep resolving
        assertEquals("32-2024", global.getId());
        assertEquals("32", china.getCategories().get(0).getModifications().get(0).getGenerationId());
        global.getCategories().get(0).getModifications()
                .forEach(m -> assertEquals("32-2024", m.getGenerationId()));
    }

    @Test
    void uniqueIds_areUntouched() {
        var a = gen("32", "I", 2010, "a");
        var b = gen("45", "II", 2015, "b");
        VehicleCatalogService.disambiguateDuplicateGenerationIds(model(a, b));
        assertEquals("32", a.getId());
        assertEquals("45", b.getId());
    }

    @Test
    void derivedIdThatIsAlreadyTaken_getsASuffix_andNoYearFallsBackTo2() {
        var a = gen("32", "I", 2024, "a");
        var b = gen("32-2024", "odd", 2024, "b");
        var c = gen("32", "I Restyle", 2024, "c");
        var d = gen("32", "no year", null, "d");
        VehicleCatalogService.disambiguateDuplicateGenerationIds(model(a, b, c, d));
        assertEquals("32", a.getId());
        assertEquals("32-2024", b.getId());
        assertEquals("32-2024-2", c.getId());
        assertEquals("32-2", d.getId());
    }

    @Test
    void generationPublicId_prefersStoredPublicId_thenSourceId_thenDbId() {
        assertEquals("32-2024", VehicleCatalogService.generationPublicId(
                VehicleGeneration.builder().id(7L).legacySourceId("32").publicId("32-2024").build()));
        assertEquals("32", VehicleCatalogService.generationPublicId(
                VehicleGeneration.builder().id(7L).legacySourceId("32").build()));
        assertEquals("7", VehicleCatalogService.generationPublicId(
                VehicleGeneration.builder().id(7L).build()));
    }

    @Test
    void twinWithoutModifications_showsItsSiblingsUnderItsOwnId() {
        var c12 = gen("45", "II (C12)", 2011, "75676", "11643");
        var china = gen("45-2016", "II (China Market)", 2016);
        china.setCategories(List.of());
        var other = gen("17", "III", 2015, "x");
        VehicleCatalogService.shareModificationsBetweenSourceTwins(
                List.of(VehicleGeneration.builder().legacySourceId("45").build(),
                        VehicleGeneration.builder().legacySourceId("45").publicId("45-2016").build(),
                        VehicleGeneration.builder().legacySourceId("17").build()),
                List.of(c12, china, other));

        var shared = china.getCategories().get(0).getModifications();
        assertEquals(List.of("75676", "11643"), shared.stream().map(VehicleModificationEntry::getId).toList());
        shared.forEach(m -> assertEquals("45-2016", m.getGenerationId()));
        // the donor keeps its own ids, the unrelated generation is untouched
        c12.getCategories().get(0).getModifications().forEach(m -> assertEquals("45", m.getGenerationId()));
        assertEquals(1, other.getCategories().get(0).getModifications().size());
    }

    @Test
    void twinsThatBothHaveModifications_areLeftAlone() {
        var a = gen("45", "II (C12)", 2011, "1");
        var b = gen("45-2016", "II (China Market)", 2016, "2");
        VehicleCatalogService.shareModificationsBetweenSourceTwins(
                List.of(VehicleGeneration.builder().legacySourceId("45").build(),
                        VehicleGeneration.builder().legacySourceId("45").publicId("45-2016").build()),
                List.of(a, b));
        assertEquals("2", b.getCategories().get(0).getModifications().get(0).getId());
    }

    // V121: the source lists some modifications under both variants of a split generation, each with
    // its own years (Ford Granada id 32: «I» 1972–1977 and «I (US)» 1975–1980 share six engines).

    private static VehicleSharedModificationEntry shared(String id, Integer... years) {
        VehicleSharedModificationEntry e = new VehicleSharedModificationEntry();
        e.setId(id);
        e.setOfferedYears(List.of(years));
        return e;
    }

    @Test
    void sharedModification_isShownUnderTheOtherVariant_sameId_ownGeneration_ownYears() {
        var us = gen("32", "I (US)", 1975, "18882", "18855");
        us.getCategories().get(0).setId("1");
        us.getCategories().get(0).getModifications().forEach(m -> m.setOfferedYears(List.of(1975, 1976, 1977)));
        var eu = gen("32-1972", "I", 1972, "4565");
        eu.getCategories().get(0).setId("1");
        eu.setSharedModifications(List.of(shared("18882", 1972, 1973, 1974)));

        VehicleCatalogService.applySharedModifications(List.of(us, eu));

        var euMods = eu.getCategories().get(0).getModifications();
        assertEquals(List.of("4565", "18882"), euMods.stream().map(VehicleModificationEntry::getId).toList());
        var copy = euMods.get(1);
        assertEquals("32-1972", copy.getGenerationId());
        assertEquals("I", copy.getGenerationName());
        assertEquals(List.of(1972, 1973, 1974), copy.getOfferedYears());
        // the row's own variant is untouched — its years and generation stay
        var own = us.getCategories().get(0).getModifications().get(0);
        assertEquals("32", own.getGenerationId());
        assertEquals(List.of(1975, 1976, 1977), own.getOfferedYears());
        assertEquals(2, us.getCategories().get(0).getModifications().size());
    }

    @Test
    void sharedModification_inABodyTheVariantDoesNotHaveYet_bringsThatBody() {
        var argentina = gen("20", "VI (Argentina)", 1969, "17890");
        argentina.getCategories().get(0).setId("1");
        argentina.getCategories().get(0).setName("Sedan");
        var us = gen("20-1968", "VI (US)", 1968, "22000");
        us.getCategories().get(0).setId("3");
        us.setSharedModifications(List.of(shared("17890", 1968)));

        VehicleCatalogService.applySharedModifications(List.of(argentina, us));

        assertEquals(List.of("3", "1"), us.getCategories().stream().map(VehicleGenerationCategoryEntry::getId).toList());
        var sedan = us.getCategories().get(1);
        assertEquals("Sedan", sedan.getName());
        assertEquals("17890", sedan.getModifications().get(0).getId());
        assertEquals(List.of(1968), sedan.getModifications().get(0).getOfferedYears());
    }

    @Test
    void sharedModification_noSiblingHasIt_orItIsAlreadyOwn_changesNothing() {
        var a = gen("45", "II", 1977, "1");
        a.getCategories().get(0).setId("1");
        a.setSharedModifications(List.of(shared("1", 1977), shared("missing", 1980)));
        VehicleCatalogService.applySharedModifications(List.of(a));
        assertEquals(List.of("1"), a.getCategories().get(0).getModifications().stream().map(VehicleModificationEntry::getId).toList());
    }

    @Test
    void sharedModifications_roundTripThroughTheDbColumnShape() {
        var stored = VehicleCatalogSourceResync.sharedModificationsColumn(List.of(shared("18882", 1972, 1973)));
        assertEquals(List.of(java.util.Map.of("id", "18882", "offeredYears", List.of(1972, 1973))), stored);
        var back = VehicleCatalogService.toSharedEntries(stored);
        assertEquals("18882", back.get(0).getId());
        assertEquals(List.of(1972, 1973), back.get(0).getOfferedYears());
        assertEquals(null, VehicleCatalogService.toSharedEntries(null));
        assertEquals(null, VehicleCatalogSourceResync.sharedModificationsColumn(List.of()));
    }

    @Test
    void aVariantWithOnlySharedModifications_getsExactlyThoseWithItsYears_notTheSiblingsWholeList() {
        // Territory id 9149: «CX» 2022–2026 owns four engines, «CX (China)» 2018–2021 has none of its own
        // and the source lists three of them for it. Before 2026-11-21 the twin heuristic copied all four
        // with CX's years, so 2018–2021 offered no body at all.
        var cx = gen("9149", "CX", 2022, "75290", "75292", "75293", "75294");
        cx.getCategories().get(0).setId("5");
        cx.getCategories().get(0).getModifications().forEach(m -> m.setOfferedYears(List.of(2022, 2023)));
        var china = gen("9149-2018", "CX (China)", 2018);
        china.setCategories(List.of());
        china.setSharedModifications(List.of(shared("75290", 2018, 2019), shared("75292", 2018), shared("75293", 2021)));
        var entries = List.of(cx, china);

        VehicleCatalogService.applySharedModifications(entries);
        VehicleCatalogService.shareModificationsBetweenSourceTwins(
                List.of(VehicleGeneration.builder().legacySourceId("9149").build(),
                        VehicleGeneration.builder().legacySourceId("9149").publicId("9149-2018").build()),
                entries);

        var mods = china.getCategories().get(0).getModifications();
        assertEquals(List.of("75290", "75292", "75293"), mods.stream().map(VehicleModificationEntry::getId).toList());
        assertEquals(List.of(2018, 2019), mods.get(0).getOfferedYears());
        mods.forEach(m -> assertEquals("9149-2018", m.getGenerationId()));
    }
}

