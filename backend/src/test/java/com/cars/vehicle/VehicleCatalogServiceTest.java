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
    void loadsCatalogFromTurboAz() {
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
    void meta_includesEngineVolumesAndFuelMetadata() {
        var meta = vehicleCatalogService.meta();
        assertFalse(meta.getEngineVolumes().isEmpty());
        assertFalse(meta.getFuelTypes().isEmpty());
        assertFalse(meta.getFuelTypes().getFirst().getDependentFields().isEmpty());
    }
}
