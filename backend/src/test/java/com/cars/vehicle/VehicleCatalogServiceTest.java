package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class VehicleCatalogServiceTest {

    @Autowired
    private VehicleCatalogService vehicleCatalogService;

    @Test
    void loadsCatalogFromClasspath() {
        assertFalse(vehicleCatalogService.getCatalog().getMakes().isEmpty());
        assertTrue(vehicleCatalogService.getCatalog().getMakes().size() >= 100);
    }

    @Test
    void searchMakes_findsToyota() {
        var results = vehicleCatalogService.searchMakes("toyo", 10, false);
        assertFalse(results.isEmpty());
        assertTrue(results.stream().anyMatch(m -> m.getName().equalsIgnoreCase("Toyota")));
    }

    @Test
    void popularMakes_returnsKnownBrands() {
        var popular = vehicleCatalogService.popularMakes();
        assertFalse(popular.isEmpty());
        assertTrue(popular.stream().anyMatch(m -> "Toyota".equalsIgnoreCase(m.getName())));
    }

    @Test
    void modelsForMake_returnsToyotaModels() {
        var makes = vehicleCatalogService.searchMakes("Toyota", 1, false);
        String makeId = makes.getFirst().getId();
        List<VehicleModelResponse> models = vehicleCatalogService.modelsForMake(makeId, "cam", 10);
        assertFalse(models.isEmpty());
        assertTrue(models.stream().anyMatch(m -> m.getName().toLowerCase().contains("camry")));
    }

    @Test
    void meta_includesColorsAndYears() {
        var meta = vehicleCatalogService.meta();
        assertFalse(meta.getColors().isEmpty());
        assertFalse(meta.getYears().isEmpty());
        assertFalse(meta.getCategories().isEmpty());
    }

    @Test
    void categoriesForModel_returnsFilteredOptionsForCamry() {
        var makes = vehicleCatalogService.searchMakes("Toyota", 1, false);
        String makeId = makes.getFirst().getId();
        var models = vehicleCatalogService.modelsForMake(makeId, "Camry", 1);
        String modelId = models.getFirst().getId();

        var categories = vehicleCatalogService.categoriesForModel(makeId, modelId, "Camry");
        assertFalse(categories.isEmpty());
        assertTrue(categories.size() <= 10);
    }

    @Test
    void modelProfile_returnsSportageCascadeData() {
        var makes = vehicleCatalogService.searchMakes("Kia", 1, false);
        String makeId = makes.getFirst().getId();
        var models = vehicleCatalogService.modelsForMake(makeId, "Sportage", 1);
        String modelId = models.getFirst().getId();

        var profile = vehicleCatalogService.modelProfile(makeId, modelId, "Sportage");
        assertFalse(profile.getGenerations().isEmpty());
        assertFalse(profile.getModifications().isEmpty());
        assertTrue(profile.getModifications().stream().anyMatch(m -> m.getFuelTypeName() != null));
        assertTrue(profile.getModifications().stream().anyMatch(m -> m.getPowerHp() != null));
        assertTrue(profile.getVariants().isEmpty());
    }

    @Test
    void modelProfile_returnsTerracanProductionYears() {
        var profile = vehicleCatalogService.modelProfile("1", "111", "Terracan");
        assertFalse(profile.getYears().isEmpty());
        assertTrue(profile.getYears().contains(2001));
        assertTrue(profile.getYears().contains(2006));
        assertFalse(profile.getGenerations().isEmpty());
        assertTrue(profile.getGenerations().stream().anyMatch(g -> g.getName().contains("Restaylinq")));
    }

    @Test
    void meta_includesGearsMarketsAndExtras() {
        var meta = vehicleCatalogService.meta();
        assertFalse(meta.getGears().isEmpty());
        assertFalse(meta.getMarkets().isEmpty());
        assertFalse(meta.getExtras().isEmpty());
        assertFalse(meta.getSeats().isEmpty());
    }

    @Test
    void modelProfile_cascadeFiltersTerracanByYear() {
        var filter = VehicleProfileFilter.builder().year(2004).build();
        var profile = vehicleCatalogService.modelProfile("1", "111", filter);
        assertEquals(2, profile.getGenerations().size());
    }

    @Test
    void modelProfile_terracanIncludesDieselFuelType() {
        var filter = VehicleProfileFilter.builder().year(2004).generationId("44").build();
        var profile = vehicleCatalogService.modelProfile("1", "111", filter);
        assertTrue(
                profile.getFuelTypes().stream().anyMatch(f -> "Dizel".equalsIgnoreCase(f.getName())),
                "Terracan should include Dizel from specs supplement or generation data"
        );
    }

    /**
     * Regression (2026-10-18): model-wide listing specs were fanned into every generation, so the
     * 2012 Sorento offered the 2020+ generation's Hybrid / Plug-in Hybrid. A generation with real
     * catalog modifications must offer exactly its own fuel types (here: Benzin, Dizel, Qaz).
     */
    @Test
    void modelProfile_generationWithRealMods_offersOnlyItsOwnFuelTypes() {
        var gen2012 = vehicleCatalogService.modelProfile("8", "122",
                VehicleProfileFilter.builder().year(2012).generationId("45").build());
        var fuels = gen2012.getFuelTypes().stream().map(f -> f.getName()).toList();
        assertEquals(java.util.Set.of("Benzin", "Dizel", "Qaz"), java.util.Set.copyOf(fuels), fuels.toString());

        var restyle = vehicleCatalogService.modelProfile("8", "122",
                VehicleProfileFilter.builder().year(2012).generationId("46").build());
        assertTrue(restyle.getFuelTypes().stream().noneMatch(f -> f.getName().contains("Hibrid")),
                restyle.getFuelTypes().toString());

        // The newest generation still has its hybrids — they are its own real modifications.
        var gen2023 = vehicleCatalogService.modelProfile("8", "122",
                VehicleProfileFilter.builder().year(2023).generationId("232").build());
        assertTrue(gen2023.getFuelTypes().stream().anyMatch(f -> f.getName().equals("Hibrid")),
                gen2023.getFuelTypes().toString());
    }

    @Test
    void modelProfile_returnsBmw116CascadeData() {
        var profile = vehicleCatalogService.modelProfile("3", "23", "116");
        assertFalse(profile.getGenerations().isEmpty());
        assertFalse(profile.getModifications().isEmpty());
        assertTrue(profile.getModifications().stream().anyMatch(m -> "GASOLINE".equals(m.getFuelType())));
        assertTrue(profile.getModifications().stream().anyMatch(m -> m.getEngineVolumeCc() != null));
        assertTrue(profile.getVariants().isEmpty());
    }

    @Test
    void categoriesForModel_usesStoredSpecsForBmw116() {
        var categories = vehicleCatalogService.categoriesForModel("3", "23", "116");
        assertFalse(categories.isEmpty());
        assertTrue(categories.stream().anyMatch(c -> c.getName().contains("Hetçbek")));
    }

    @Test
    void pickerModelsForMake_sortsCuratedPopularModelsFirst() {
        var makes = vehicleCatalogService.searchMakes("Hyundai", 1, false);
        String makeId = makes.getFirst().getId();
        List<com.cars.vehicle.dto.VehiclePickerModelResponse> models =
                vehicleCatalogService.pickerModelsForMake(makeId, "");
        List<String> firstFive = models.stream().map(com.cars.vehicle.dto.VehiclePickerModelResponse::getName)
                .limit(5).toList();
        assertEquals(List.of("Sonata", "Elantra", "Santa Fe", "Accent", "Tucson"), firstFive);
        // Popular items must also win the "suggested" flag, so they still appear in the
        // picker's default filtered view, not only after the user clicks "show all".
        assertTrue(models.stream().limit(5).allMatch(com.cars.vehicle.dto.VehiclePickerModelResponse::isSuggested));
    }

    @Test
    void pickerModelsForMake_sortsCuratedPopularGroupsFirstForGroupedMake() {
        List<com.cars.vehicle.dto.VehiclePickerModelResponse> models =
                vehicleCatalogService.pickerModelsForMake("4", "");
        List<String> firstThree = models.stream().map(com.cars.vehicle.dto.VehiclePickerModelResponse::getName)
                .limit(3).toList();
        assertEquals(List.of("E-Class", "C-Class", "Vito"), firstThree);
    }

    @Test
    void pickerModelsForMake_searchFindsTheGroupThroughOneOfItsModels() {
        // 2026-11-16: «C 300» / «320» found nothing — those models are offered only as their group
        var mercedes = vehicleCatalogService.pickerModelsForMake("4", "C 300");
        var cClass = mercedes.stream().filter(m -> m.getName().equals("C-Class")).findFirst().orElseThrow();
        assertTrue(cClass.isSeries());
        assertTrue(cClass.getMatchedModel().startsWith("C 300"), cClass.getMatchedModel());

        var bmw = vehicleCatalogService.pickerModelsForMake("3", "320");
        assertEquals("320", bmw.stream().filter(m -> m.getName().equals("3-series")).findFirst().orElseThrow()
                .getMatchedModel());

        // the group's own name still matches directly — no member is named then
        var byName = vehicleCatalogService.pickerModelsForMake("4", "C-Class");
        assertEquals(null, byName.stream().filter(m -> m.getName().equals("C-Class")).findFirst().orElseThrow()
                .getMatchedModel());
        assertTrue(vehicleCatalogService.pickerModelsForMake("4", "zzz no such model").isEmpty());
        // without a query every group carries its own models, for clients that search locally
        var all = vehicleCatalogService.pickerModelsForMake("3", "");
        assertTrue(all.stream().filter(m -> m.getName().equals("3-series")).findFirst().orElseThrow()
                .getMemberModels().contains("320"));
        assertEquals(null, all.stream().filter(m -> !m.isSeries()).findFirst().orElseThrow().getMemberModels());
    }

    @Test
    void pickerModelsForMake_popularUngroupedModelRanksAmongPopularGroups() {
        // BMW mixes real series-groups (5-series, 3-series, ...) with ungrouped flat models
        // (X5) in one picker list. X5 is curated popular (rank 3) — it must not get stuck
        // behind every group just because it's wrapped in the synthetic "ungrouped" bucket.
        List<com.cars.vehicle.dto.VehiclePickerModelResponse> models =
                vehicleCatalogService.pickerModelsForMake("3", "");
        List<String> firstFour = models.stream().map(com.cars.vehicle.dto.VehiclePickerModelResponse::getName)
                .limit(4).toList();
        assertEquals(List.of("5-series", "3-series", "X5", "7-series"), firstFour);
    }

    @Test
    void pickerModelsForMake_includesEClassAsDirectSeries() {
        List<com.cars.vehicle.dto.VehiclePickerModelResponse> models =
                vehicleCatalogService.pickerModelsForMake("4", "");
        assertFalse(models.isEmpty());
        var eClass = models.stream()
                .filter(m -> "E-Class".equalsIgnoreCase(m.getName()))
                .findFirst();
        assertTrue(eClass.isPresent());
        assertTrue(eClass.get().isSeries());
        assertEquals("group-7", eClass.get().getId());
        assertTrue(eClass.get().isSuggested());
    }

    @Test
    void modelProfile_groupCClass2019_includesAllBodyTypes() {
        var profile = vehicleCatalogService.modelProfile(
                "4",
                "group-6",
                com.cars.vehicle.VehicleProfileFilter.builder()
                        .modelName("C-Class")
                        .year(2019)
                        .build()
        );
        assertFalse(profile.getCategories().isEmpty());
        var names = profile.getCategories().stream()
                .map(com.cars.vehicle.dto.VehicleOptionResponse::getName)
                .map(String::toLowerCase)
                .collect(java.util.stream.Collectors.toSet());
        assertTrue(names.stream().anyMatch(n -> n.contains("sedan")), "missing Sedan: " + names);
        assertTrue(names.stream().anyMatch(n -> n.contains("kupe")), "missing Kupe: " + names);
        assertTrue(names.stream().anyMatch(n -> n.contains("kabriolet")), "missing Kabriolet: " + names);
        assertTrue(names.stream().anyMatch(n -> n.contains("universal")), "missing Universal: " + names);
    }

    @Test
    void modelProfile_groupEClass_returnsYears() {
        var profile = vehicleCatalogService.modelProfile("4", "group-7", "E-Class");
        assertFalse(profile.getYears().isEmpty());
    }

    @Test
    void modelGroupsForMake_searchFindsEClassGroup() {
        List<com.cars.vehicle.dto.VehicleModelGroupResponse> groups =
                vehicleCatalogService.modelGroupsForMake("4", "E-Class");
        assertFalse(groups.isEmpty());
        assertTrue(groups.stream().anyMatch(g -> "E-Class".equalsIgnoreCase(g.getName())));
        assertTrue(groups.stream().flatMap(g -> g.getModels().stream())
                .anyMatch(m -> "E 200".equalsIgnoreCase(m.getName())));
    }

    @Test
    void modelGroupsForMake_returnsMercedesCClassGroup() {
        List<com.cars.vehicle.dto.VehicleModelGroupResponse> groups =
                vehicleCatalogService.modelGroupsForMake("4", "c 180");
        assertFalse(groups.isEmpty());
        assertTrue(groups.stream().anyMatch(g -> "C-Class".equalsIgnoreCase(g.getName())));
        assertTrue(groups.stream().flatMap(g -> g.getModels().stream())
                .anyMatch(m -> "C 180".equalsIgnoreCase(m.getName())));
    }

    @Test
    void groupedMakes_returnsPopularAndAllOthers() {
        var grouped = vehicleCatalogService.groupedMakes();
        assertFalse(grouped.getPopular().isEmpty());
        assertFalse(grouped.getOther().isEmpty());
        assertEquals(grouped.getPopular().size() + grouped.getOther().size(), grouped.getTotalCount());
        assertTrue(grouped.getTotalCount() >= 100);
        assertTrue(grouped.getPopular().stream().allMatch(VehicleMakeResponse::isPopular));
        assertTrue(grouped.getOther().stream().noneMatch(VehicleMakeResponse::isPopular));
    }

    @Test
    void extraSearchAliases_includesIdAndName() {
        var extras = vehicleCatalogService.getCatalog().getExtras();
        assertFalse(extras.isEmpty());
        var abs = extras.stream()
                .filter(o -> "ABS".equalsIgnoreCase(o.getName()))
                .findFirst()
                .orElseThrow();
        var byName = vehicleCatalogService.extraSearchAliases(List.of("ABS"));
        assertEquals(1, byName.size());
        assertTrue(byName.getFirst().contains("ABS"));
        assertTrue(byName.getFirst().contains(abs.getId()));
        var byId = vehicleCatalogService.extraSearchAliases(List.of(abs.getId()));
        assertTrue(byId.getFirst().contains("ABS"));
        assertTrue(byId.getFirst().contains(abs.getId()));
    }

    // Kia "Cerato Koup" (id=1180) was long thought to have zero generations of its own —
    // the external source's public /autocatalog browse page returns nothing for this id.
    // 2026-10-06: proven that was the WRONG data source — the source's real ad-posting catalog
    // API (api/v2/catalog/form_data.json, see fetch-external-posting-catalog.py) has a full,
    // direct 2-generation / 8-modification tree for it, imported into vehicle-generations/8.json by
    // scripts/import-formdata-trees.py. No parent-model borrowing needed or used.
    @Test
    void modelProfile_ceratoKoupHasItsOwnDirectData() {
        var profile = vehicleCatalogService.modelProfile("8", "1180", "Cerato Koup");
        assertFalse(profile.getGenerations().isEmpty());
        assertFalse(profile.getModifications().isEmpty());
        assertTrue(
                profile.getCategories().stream().allMatch(c -> c.getName().contains("Kupe")),
                "Cerato Koup is Kupe-only: " + profile.getCategories()
        );
        assertTrue(profile.getModifications().stream().allMatch(m -> "Kupe".equals(m.getCategoryName())));
        assertEquals("1180", profile.getModelId());
    }

    // Toyota "Crown Kluger" (6138) and "Crown Signia" (6140) — same discovery, each has its own
    // direct generation data (both "Offroader / SUV, 5 qapı", 2021-2026 / 2023-2026
    // respectively) — two distinct models that happen to share a body type must not bleed into
    // each other.
    @Test
    void modelProfile_crownVariantsEachResolveIndependently() {
        var kluger = vehicleCatalogService.modelProfile("23", "6138", "Crown Kluger");
        var signia = vehicleCatalogService.modelProfile("23", "6140", "Crown Signia");
        assertFalse(kluger.getGenerations().isEmpty());
        assertFalse(signia.getGenerations().isEmpty());
        assertEquals("6138", kluger.getModelId());
        assertEquals("6140", signia.getModelId());
    }

    @Test
    void modelProfile_unknownModelStaysEmpty() {
        var profile = vehicleCatalogService.modelProfile("8", "no-such-model-id", "Nothing");
        assertTrue(profile.getGenerations().isEmpty());
        assertTrue(profile.getModifications().isEmpty());
    }

    @Test
    void resolveListingCatalogDisplay_ceratoKoupResolvesDirectly() {
        var display = vehicleCatalogService.resolveListingCatalogDisplay(
                "Kia", "Cerato Koup", "45", "72529", null, List.of());
        assertEquals("8", display.makeId());
        assertEquals("1180", display.modelId());
        assertEquals("II", display.generationName());
        assertEquals("2.0 l / 150 a.g.", display.modificationName());
    }

    // A model with its own flat modelId resolved, but genuinely zero generations anywhere
    // (confirmed against the source's real catalog API too, not just the old /autocatalog page —
    // "Mercedes SSK" never shipped a modern trim at all) must never guess a label by scanning
    // unrelated models in the same make — a plausible-looking wrong generation/modification name
    // is worse than none.
    @Test
    void resolveListingCatalogDisplay_modelWithoutAnyDataStaysUnlabeled() {
        var display = vehicleCatalogService.resolveListingCatalogDisplay(
                "Mercedes", "SSK", "32", "24944", null, List.of());
        assertEquals("4", display.makeId());
        assertEquals("1221", display.modelId());
        assertEquals(null, display.generationName());
        assertEquals(null, display.modificationName());
    }

    // A named series group (e.g. "E-Class") has no flat modelId of its own — resolution must
    // still search every member model's entry in the make's shard to find the label.
    @Test
    void resolveListingCatalogDisplay_groupedModelNameStillResolvesAcrossMembers() {
        var display = vehicleCatalogService.resolveListingCatalogDisplay(
                "Mercedes", "E-Class", "32", null, null, List.of());
        assertEquals("4", display.makeId());
        assertNotNull(display.generationName());
    }

    /**
     * The source names one Kia K3 generation (id 45) by the body picked before it (V112): sedan
     * "II (China Market) (2019 – 2022)", 5-door hatchback "II (BD) (2018 – 2021)".
     */
    @Test
    void modelProfile_k3GenerationNameAndYearsFollowTheChosenBody() {
        var hatch = vehicleCatalogService.modelProfile("8", "3952",
                VehicleProfileFilter.builder().year(2020).categoryId("2").build());
        var hatchGen = hatch.getGenerations().stream().filter(g -> "45".equals(g.getId())).findFirst().orElseThrow();
        assertEquals("II (BD)", hatchGen.getName());
        assertEquals("2018 – 2021", hatchGen.getYearsLabel());

        var sedan = vehicleCatalogService.modelProfile("8", "3952",
                VehicleProfileFilter.builder().year(2020).categoryId("1").build());
        var sedanGen = sedan.getGenerations().stream().filter(g -> "45".equals(g.getId())).findFirst().orElseThrow();
        assertEquals("II (China Market)", sedanGen.getName());
        assertEquals("2019 – 2022", sedanGen.getYearsLabel());

        // the body chosen by name (old clients) resolves the same way
        var byName = vehicleCatalogService.modelProfile("8", "3952",
                VehicleProfileFilter.builder().year(2020).categoryName("Hetçbek, 5 qapı").build());
        assertTrue(byName.getGenerations().stream().anyMatch(g -> "II (BD)".equals(g.getName())));
    }

    /** A listing shows the generation name of the body its modification was posted under (V112). */
    @Test
    void resolveListingCatalogDisplay_generationNameFollowsTheListingsBody() {
        assertEquals("II (BD)", vehicleCatalogService.resolveListingCatalogDisplay(
                "Kia", "K3", "45", "77138", null, List.of()).generationName());
        assertEquals("II (China Market)", vehicleCatalogService.resolveListingCatalogDisplay(
                "Kia", "K3", "45", "75539", null, List.of()).generationName());
        assertEquals("I", vehicleCatalogService.resolveListingCatalogDisplay(
                "Kia", "Forte", "32", "24997", null, List.of()).generationName());
        // generation only, no modification → its own name
        assertEquals("II (China Market)", vehicleCatalogService.resolveListingCatalogDisplay(
                "Kia", "K3", "45", null, null, List.of()).generationName());
    }
}
