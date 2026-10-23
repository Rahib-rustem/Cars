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
}
