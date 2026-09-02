package com.cars.mobile;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class MobileCatalogConfigService {

    /** Matches {@code PUBLIC_SHOWROOM_PROGRAM_ENABLED} — no separate backend kill-switch yet. */
    private static final boolean SHOWROOM_PROGRAM_ENABLED = true;

    @Value("${app.product.order-listings-enabled:false}")
    private boolean orderListingsEnabled;

    public MobileCatalogConfigResponse getConfig() {
        return new MobileCatalogConfigResponse(orderListingsEnabled, SHOWROOM_PROGRAM_ENABLED);
    }
}
