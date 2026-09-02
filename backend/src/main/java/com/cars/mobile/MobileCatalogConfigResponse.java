package com.cars.mobile;

/**
 * Runtime product flags for buyer catalog UX — mirrors web compile-time flags in
 * {@code packages/shared/src/product/flags.ts} but reflects what the backend actually serves.
 */
public record MobileCatalogConfigResponse(
        boolean orderListingsEnabled,
        boolean showroomProgramEnabled
) {}
