package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleMakeResponse;
import com.cars.vehicle.dto.VehicleModelResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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
}
