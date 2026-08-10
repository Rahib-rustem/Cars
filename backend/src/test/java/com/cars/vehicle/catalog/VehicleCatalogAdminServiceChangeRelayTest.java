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

    @BeforeEach
    void setUp() {
        makeRepository = mock(VehicleMakeRepository.class);
        changeRelay = mock(VehicleCatalogChangeRelay.class);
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
                new ObjectMapper()
        );
        when(makeRepository.save(any(VehicleMake.class))).thenAnswer(inv -> inv.getArgument(0));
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
}
