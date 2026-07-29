package com.cars.vehicle;

import com.cars.vehicle.catalog.VehicleMake;
import com.cars.vehicle.catalog.VehicleMakeRepository;
import com.cars.vehicle.catalog.VehicleModel;
import com.cars.vehicle.catalog.VehicleModelGroup;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * Regression coverage for two real bugs found while diagnosing "Hyundai has no models,
 * BMW has models but no generations" in production: {@link VehicleCatalogBackfillRunner}
 * was processing the flat models[] list before modelGroups[], so a model's real group
 * assignment was silently lost whenever it also appeared in the flat (deduplicated union)
 * list — which every model does, by the source data's own structure.
 */
@SpringBootTest
@Transactional
class VehicleCatalogBackfillRunnerTest {

    @Autowired
    private VehicleCatalogBackfillRunner runner;

    @Autowired
    private VehicleMakeRepository makeRepository;

    @Test
    void backfillModels_modelListedInBothGroupAndFlatList_keepsItsGroup() {
        VehicleMake make = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-group-order")
                .name("Test Make")
                .build());

        VehicleModelGroupEntry groupEntry = new VehicleModelGroupEntry();
        groupEntry.setId("test-group-1");
        groupEntry.setName("Test Group");
        VehicleModelEntry sharedModel = new VehicleModelEntry();
        sharedModel.setId("test-model-shared");
        sharedModel.setName("Shared Model");
        groupEntry.setModels(List.of(sharedModel));

        VehicleModelEntry flatOnlyModel = new VehicleModelEntry();
        flatOnlyModel.setId("test-model-flat-only");
        flatOnlyModel.setName("Flat Only Model");

        // Source data always duplicates group members into the flat list too — this is what
        // makes processing order matter.
        VehicleModelEntry sharedModelInFlatList = new VehicleModelEntry();
        sharedModelInFlatList.setId("test-model-shared");
        sharedModelInFlatList.setName("Shared Model");

        VehicleMakeEntry makeEntry = new VehicleMakeEntry();
        makeEntry.setId("test-make-group-order");
        makeEntry.setName("Test Make");
        makeEntry.setModelGroups(List.of(groupEntry));
        makeEntry.setModels(List.of(sharedModelInFlatList, flatOnlyModel));

        Map<String, VehicleModelGroup> groupsByLegacyId = runner.backfillModelGroups(make, makeEntry.getModelGroups());
        Map<String, VehicleModel> modelsByLegacyId = runner.backfillModels(make, makeEntry, groupsByLegacyId);

        VehicleModel shared = modelsByLegacyId.get("test-model-shared");
        assertNotNull(shared);
        assertNotNull(shared.getModelGroup(), "model present in both modelGroups[] and models[] must keep its real group");
        assertEquals("test-group-1", shared.getModelGroup().getLegacySourceId());

        VehicleModel flatOnly = modelsByLegacyId.get("test-model-flat-only");
        assertNotNull(flatOnly);
        assertNull(flatOnly.getModelGroup(), "a genuinely ungrouped model must stay ungrouped");
    }
}
