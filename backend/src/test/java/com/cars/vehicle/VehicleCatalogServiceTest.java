package com.cars.vehicle;

import com.cars.vehicle.dto.VehicleModelResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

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
    void variantsForModel_returnsFilteredOptionsForSportage() {
        var makes = vehicleCatalogService.searchMakes("Kia", 1, false);
        String makeId = makes.getFirst().getId();
        var models = vehicleCatalogService.modelsForMake(makeId, "Sportage", 1);
        String modelId = models.getFirst().getId();

        var variants = vehicleCatalogService.variantsForModel(makeId, modelId);
        assertFalse(variants.isEmpty());
        assertTrue(variants.stream().anyMatch(v -> "GASOLINE".equals(v.getFuelType())));
        assertTrue(variants.stream().anyMatch(v -> v.getEngineVolume() != null && v.getPower() != null));
        assertTrue(variants.stream().anyMatch(v -> v.getTransmission() != null));
    }

    @Test
    void modelProfile_returnsTerracanProductionYears() {
        var profile = vehicleCatalogService.modelProfile("1", "111", "Terracan");
        assertFalse(profile.getYears().isEmpty());
        assertTrue(profile.getYears().contains(2001));
        assertTrue(profile.getYears().contains(2006));
        assertTrue(profile.getVariants().stream().anyMatch(v -> "GASOLINE".equals(v.getFuelType())));
        assertTrue(profile.getVariants().stream().anyMatch(v -> Integer.valueOf(3497).equals(v.getEngineVolume())));
    }

    @Test
    void variantsForModel_usesStoredSpecsForBmw116() {
        var variants = vehicleCatalogService.variantsForModel("3", "23");
        assertFalse(variants.isEmpty());
        assertTrue(variants.stream().anyMatch(v -> "GASOLINE".equals(v.getFuelType())));
        assertTrue(variants.stream().anyMatch(v -> Integer.valueOf(1600).equals(v.getEngineVolume())));
    }

    @Test
    void categoriesForModel_usesStoredSpecsForBmw116() {
        var categories = vehicleCatalogService.categoriesForModel("3", "23", "116");
        assertFalse(categories.isEmpty());
        assertTrue(categories.stream().anyMatch(c -> c.getName().contains("Hetçbek")));
    }

    @Test
    void meta_includesEngineVolumesAndFuelMetadata() {
        var meta = vehicleCatalogService.meta();
        assertFalse(meta.getEngineVolumes().isEmpty());
        assertFalse(meta.getFuelTypes().isEmpty());
        assertFalse(meta.getFuelTypes().getFirst().getDependentFields().isEmpty());
    }
}
