package com.cars.common;

import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.boot.actuate.info.InfoEndpoint;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Re-exposes the real actuator health/info endpoints under /api — the path the public domain's
 * proxy (Amplify rewrite) actually forwards. Actuator itself stays mounted at the plain
 * /actuator/* it always has (management.endpoints.web.base-path, unchanged) so whatever EB's own
 * internal ALB health check already points at keeps working exactly as before — this is
 * additive, not a replacement. Delegates to the real HealthEndpoint/InfoEndpoint beans, so it's
 * the same DB-connectivity check and git/build info, not a separate implementation to drift out
 * of sync.
 */
@RestController
public class PublicHealthController {

    private final HealthEndpoint healthEndpoint;
    private final InfoEndpoint infoEndpoint;

    public PublicHealthController(HealthEndpoint healthEndpoint, InfoEndpoint infoEndpoint) {
        this.healthEndpoint = healthEndpoint;
        this.infoEndpoint = infoEndpoint;
    }

    @GetMapping("/api/actuator/health")
    public Map<String, String> health() {
        // Status only — matches management.endpoint.health.show-details=never. Calling
        // HealthEndpoint.health() directly bypasses that masking (it lives in the web
        // extension, not the endpoint bean), so the component breakdown has to be dropped here
        // by hand or this leaks disk paths/capacity, DB validation query, etc.
        return Map.of("status", healthEndpoint.health().getStatus().getCode());
    }

    @GetMapping("/api/actuator/info")
    public Map<String, Object> info() {
        return infoEndpoint.info();
    }
}
