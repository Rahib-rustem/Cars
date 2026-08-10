package com.cars.vehicle;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Default when Redis is off — the only instance is the one that just wrote, so refreshing it
 * directly is already correct; there is nothing to fan out to. */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "false", matchIfMissing = true)
public class LocalVehicleCatalogChangeRelay implements VehicleCatalogChangeRelay {

    private final VehicleCatalogService vehicleCatalogService;

    @Override
    public void publish() {
        vehicleCatalogService.refreshCache();
    }
}
