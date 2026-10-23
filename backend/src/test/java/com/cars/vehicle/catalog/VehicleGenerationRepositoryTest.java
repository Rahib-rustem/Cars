package com.cars.vehicle.catalog;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.dao.DataIntegrityViolationException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

        var resolvedA = generationRepository.findFirstByModelIdAndLegacySourceIdOrderByIdAsc(modelA.getId(), "32");
        var resolvedB = generationRepository.findFirstByModelIdAndLegacySourceIdOrderByIdAsc(modelB.getId(), "32");

        assertTrue(resolvedA.isPresent());
        assertTrue(resolvedB.isPresent());
        assertEquals("Generation I (Model A)", resolvedA.get().getName());
        assertEquals("Generation I (Model B)", resolvedB.get().getName());
    }

    /** K2 (V105): the source gives one id to two generations of the SAME model — both must fit. */
    @Test
    void twoGenerationsSharingASourceIdInOneModel_coexist_withTheirOwnPublicIds() {
        VehicleMake make = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-k2").name("Make K2").build());
        VehicleModel model = modelRepository.save(VehicleModel.builder()
                .legacySourceId("test-model-k2").make(make).name("K4").build());

        generationRepository.saveAndFlush(VehicleGeneration.builder()
                .legacySourceId("32").model(model).name("I (China Market)").yearFrom(2014).build());
        generationRepository.saveAndFlush(VehicleGeneration.builder()
                .legacySourceId("32").publicId("32-2024").model(model).name("I").yearFrom(2024).build());

        assertEquals(2, generationRepository.countByModelId(model.getId()));
        assertEquals("I (China Market)", generationRepository
                .findFirstByModelIdAndLegacySourceIdOrderByIdAsc(model.getId(), "32").orElseThrow().getName());
        assertEquals("32-2024", generationRepository
                .findFirstByModelIdAndLegacySourceIdAndNameAndYearsLabelOrderByIdAsc(model.getId(), "32", "I", null)
                .orElseThrow().getPublicId());
    }

    /** V106: same id AND name, different years (BMW 218 "I Restaylinq (F2x)") — both fit. */
    @Test
    void sameSourceIdAndName_differentYears_coexist() {
        VehicleMake make = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-k2-years").name("Make K2 years").build());
        VehicleModel model = modelRepository.save(VehicleModel.builder()
                .legacySourceId("test-model-k2-years").make(make).name("218").build());
        generationRepository.saveAndFlush(VehicleGeneration.builder()
                .legacySourceId("44").model(model).name("I Restaylinq (F2x)").yearsLabel("2017 – 2021").build());
        generationRepository.saveAndFlush(VehicleGeneration.builder()
                .legacySourceId("44").publicId("44-2019").model(model).name("I Restaylinq (F2x)").yearsLabel("2019 – 2024").build());
        assertEquals(2, generationRepository.countByModelId(model.getId()));
    }

    @Test
    void sameSourceIdAndSameName_inOneModel_isStillRejected() {
        VehicleMake make = makeRepository.save(VehicleMake.builder()
                .legacySourceId("test-make-k2-dup").name("Make K2 dup").build());
        VehicleModel model = modelRepository.save(VehicleModel.builder()
                .legacySourceId("test-model-k2-dup").make(make).name("Model").build());
        generationRepository.saveAndFlush(VehicleGeneration.builder()
                .legacySourceId("32").model(model).name("I").build());

        assertThrows(DataIntegrityViolationException.class, () -> generationRepository.saveAndFlush(
                VehicleGeneration.builder().legacySourceId("32").model(model).name("I").build()));
    }
}
