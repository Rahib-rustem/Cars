package com.cars.vehicle.catalog;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Regression coverage for a real data bug: generation legacy_source_id values are small,
 * reused ordinals (e.g. "32" = "I") shared across hundreds of unrelated models, not globally
 * unique. V53 scopes the uniqueness/lookup key to (model_id, legacy_source_id) instead of
 * legacy_source_id alone — this pins that both rows can coexist and are looked up correctly.
 */
@SpringBootTest
@Transactional
class VehicleGenerationRepositoryTest {

    @Autowired
    private VehicleMakeRepository makeRepository;

    @Autowired
    private VehicleModelRepository modelRepository;

    @Autowired
    private VehicleGenerationRepository generationRepository;

    @Test
    void generationsWithSameLegacyIdUnderDifferentModels_coexistAndResolveIndependently() {
        VehicleMake makeA = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-gen-a").name("Make A").build());
        VehicleMake makeB = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-gen-b").name("Make B").build());

        VehicleModel modelA = modelRepository.save(VehicleModel.builder()
                .legacySourceId("test-model-gen-a").make(makeA).name("Model A").build());
        VehicleModel modelB = modelRepository.save(VehicleModel.builder()
                .legacySourceId("test-model-gen-b").make(makeB).name("Model B").build());

        generationRepository.save(VehicleGeneration.builder()
                .legacySourceId("32").model(modelA).name("Generation I (Model A)").build());
        generationRepository.save(VehicleGeneration.builder()
                .legacySourceId("32").model(modelB).name("Generation I (Model B)").build());

        var resolvedA = generationRepository.findByModelIdAndLegacySourceId(modelA.getId(), "32");
        var resolvedB = generationRepository.findByModelIdAndLegacySourceId(modelB.getId(), "32");

        assertTrue(resolvedA.isPresent());
        assertTrue(resolvedB.isPresent());
        assertEquals("Generation I (Model A)", resolvedA.get().getName());
        assertEquals("Generation I (Model B)", resolvedB.get().getName());
    }
}
