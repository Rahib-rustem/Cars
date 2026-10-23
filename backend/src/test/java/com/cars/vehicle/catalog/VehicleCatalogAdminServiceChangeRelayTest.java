package com.cars.vehicle.catalog;

import com.cars.vehicle.VehicleCatalogChangeRelay;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.catalog.dto.VehicleMakeRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * A catalog write must never call VehicleCatalogService#refreshCache() directly — that only
 * refreshes the JVM that happens to handle the request. It must go through
 * VehicleCatalogChangeRelay so a horizontally-scaled deployment refreshes every instance (see
 * RedisVehicleCatalogChangeRelay / LocalVehicleCatalogChangeRelay).
 */
class VehicleCatalogAdminServiceChangeRelayTest {

    private VehicleMakeRepository makeRepository;
    private VehicleCatalogChangeRelay changeRelay;
    private VehicleCatalogAdminService service;
    private VehicleCatalogDeletionRepository deletionRepository;

    @BeforeEach
    void setUp() {
        makeRepository = mock(VehicleMakeRepository.class);
        changeRelay = mock(VehicleCatalogChangeRelay.class);
        deletionRepository = mock(VehicleCatalogDeletionRepository.class);
        service = new VehicleCatalogAdminService(
                makeRepository,
                mock(VehicleModelGroupRepository.class),
                mock(VehicleModelRepository.class),
                mock(VehicleGenerationRepository.class),
                mock(VehicleModificationRepository.class),
                mock(VehicleCategoryRepository.class),
                mock(VehicleReferenceOptionRepository.class),
                mock(VehicleCatalogService.class),
                changeRelay,
                new ObjectMapper(),
                deletionRepository
        );
        // like JPA: a new row gets its id on the first save
        when(makeRepository.save(any(VehicleMake.class))).thenAnswer(inv -> {
            VehicleMake m = inv.getArgument(0);
            if (m.getId() == null) {
                m.setId(77L);
            }
            return m;
        });
    }

    @Test
    void createMake_publishesChangeSignal_insteadOfRefreshingCacheDirectly() {
        VehicleMakeRequest request = new VehicleMakeRequest();
        request.setName("Hyundai");

        service.createMake(request);

        verify(changeRelay, times(1)).publish();
    }

    @Test
    void updateMake_publishesChangeSignal() {
        VehicleMake existing = new VehicleMake();
        existing.setId(1L);
        existing.setName("Hyundai");
        when(makeRepository.findById(1L)).thenReturn(java.util.Optional.of(existing));

        VehicleMakeRequest request = new VehicleMakeRequest();
        request.setName("Hyundai Motor");

        service.updateMake(1L, request);

        verify(changeRelay, times(1)).publish();
    }

    @Test
    void deleteMake_publishesChangeSignal() {
        VehicleMake existing = new VehicleMake();
        existing.setId(1L);
        existing.setName("Hyundai");
        when(makeRepository.findById(1L)).thenReturn(java.util.Optional.of(existing));

        service.deleteMake(1L);

        verify(changeRelay, times(1)).publish();
    }

    @Test
    void manualRefreshCache_delegatesToChangeRelay_notServiceDirectly() {
        service.refreshCache();

        verify(changeRelay, times(1)).publish();
    }

    @Test
    void readOnlyQueries_neverPublishChangeSignal() {
        when(makeRepository.findAll(org.mockito.ArgumentMatchers.any(org.springframework.data.domain.Pageable.class)))
                .thenReturn(org.springframework.data.domain.Page.empty());

        service.getMakes(null, org.springframework.data.domain.Pageable.unpaged());

        verify(changeRelay, never()).publish();
    }

    /** V107: an admin-created row needs an id the JSON export and the API agree on. */
    @Test
    void createMake_withoutSourceId_getsAdminPrefixedId() {
        VehicleMakeRequest request = new VehicleMakeRequest();
        request.setName("Zeekr");

        var saved = service.createMake(request);

        org.mockito.ArgumentCaptor<VehicleMake> captor = org.mockito.ArgumentCaptor.forClass(VehicleMake.class);
        verify(makeRepository, times(2)).save(captor.capture());
        org.junit.jupiter.api.Assertions.assertEquals("a77", captor.getValue().getLegacySourceId());
    }

    @Test
    void updateMake_keepsTheSourceId() {
        VehicleMake existing = new VehicleMake();
        existing.setId(1L);
        existing.setLegacySourceId("8");
        existing.setName("Kia");
        when(makeRepository.findById(1L)).thenReturn(java.util.Optional.of(existing));
        VehicleMakeRequest request = new VehicleMakeRequest();
        request.setName("KIA");

        service.updateMake(1L, request);

        org.junit.jupiter.api.Assertions.assertEquals("8", existing.getLegacySourceId());
        verify(makeRepository, times(1)).save(any(VehicleMake.class));
    }

    /** V107: a deletion is logged so the export removes it from the JSON and the resync can't revive it. */
    @Test
    void deleteMake_logsTheDeletion() {
        VehicleMake existing = new VehicleMake();
        existing.setId(1L);
        existing.setLegacySourceId("8");
        existing.setName("Kia");
        when(makeRepository.findById(1L)).thenReturn(java.util.Optional.of(existing));

        service.deleteMake(1L);

        org.mockito.ArgumentCaptor<VehicleCatalogDeletion> captor = org.mockito.ArgumentCaptor.forClass(VehicleCatalogDeletion.class);
        verify(deletionRepository).save(captor.capture());
        org.junit.jupiter.api.Assertions.assertEquals(VehicleCatalogDeletion.Entity.MAKE, captor.getValue().getEntity());
        org.junit.jupiter.api.Assertions.assertEquals("8", captor.getValue().getLegacySourceId());
        org.junit.jupiter.api.Assertions.assertEquals("Kia", captor.getValue().getName());
    }
}
