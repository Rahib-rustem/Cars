package com.cars.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MobileAppConfigServiceTest {

    private final MobileAppConfigService service = new MobileAppConfigService();

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "iosMinimumVersion", "1.4.2");
        ReflectionTestUtils.setField(service, "androidMinimumVersion", "2.1.0");
        ReflectionTestUtils.setField(service, "iosStoreUrl", "https://apps.apple.com/app/id000000000");
        ReflectionTestUtils.setField(service, "androidStoreUrl", "");
        ReflectionTestUtils.setField(service, "maintenance", false);
        ReflectionTestUtils.setField(service, "maintenanceMessage", "Planned maintenance");
    }

    @Test
    void versionBelowMinimum_requiresUpdate() {
        assertTrue(service.get("IOS", "1.4.1").updateRequired());
        assertTrue(service.get("ANDROID", "2.0.9").updateRequired());
    }

    @Test
    void equalOrNewerVersion_isAccepted() {
        assertFalse(service.get("IOS", "1.4.2").updateRequired());
        assertFalse(service.get("IOS", "1.10.0").updateRequired());
    }

    @Test
    void disabledMaintenance_doesNotExposeStaleMessageOrBlankStoreUrl() {
        assertNull(service.get("ANDROID", "2.1.0").maintenanceMessage());
        assertNull(service.get("ANDROID", "2.1.0").storeUrl());
    }
}
