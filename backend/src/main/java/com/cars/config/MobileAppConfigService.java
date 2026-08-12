package com.cars.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class MobileAppConfigService {

    @Value("${app.mobile.ios.minimum-version:1.0.0}")
    private String iosMinimumVersion;

    @Value("${app.mobile.android.minimum-version:1.0.0}")
    private String androidMinimumVersion;

    @Value("${app.mobile.ios.store-url:}")
    private String iosStoreUrl;

    @Value("${app.mobile.android.store-url:}")
    private String androidStoreUrl;

    @Value("${app.mobile.maintenance.enabled:false}")
    private boolean maintenance;

    @Value("${app.mobile.maintenance.message:}")
    private String maintenanceMessage;

    public MobileAppConfigResponse get(String platform, String appVersion) {
        boolean ios = "IOS".equals(platform);
        String minimum = ios ? iosMinimumVersion : androidMinimumVersion;
        String storeUrl = ios ? iosStoreUrl : androidStoreUrl;
        return new MobileAppConfigResponse(
                platform,
                minimum,
                compareVersions(appVersion, minimum) < 0,
                maintenance,
                maintenance ? maintenanceMessage : null,
                storeUrl == null || storeUrl.isBlank() ? null : storeUrl);
    }

    static int compareVersions(String left, String right) {
        String[] a = left.split("\\.");
        String[] b = right.split("\\.");
        for (int i = 0; i < 3; i++) {
            int compared = Integer.compare(Integer.parseInt(a[i]), Integer.parseInt(b[i]));
            if (compared != 0) return compared;
        }
        return 0;
    }
}
