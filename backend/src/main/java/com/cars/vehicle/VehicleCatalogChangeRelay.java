package com.cars.vehicle;

/**
 * Announces that an admin write changed the vehicle catalog (make/model/generation/modification/
 * reference-option), so every backend instance's in-memory cache gets refreshed — not just the
 * one instance that happened to serve the admin's request. {@link LocalVehicleCatalogChangeRelay}
 * is the single-instance default; {@link RedisVehicleCatalogChangeRelay} fans it out across
 * instances when {@code app.redis.enabled=true} (same flag NotificationRelay/RateLimitStore use).
 * Admin write paths call {@link #publish()} instead of {@code VehicleCatalogService#refreshCache()}
 * directly — that method stays the low-level "actually clear and reload this JVM's cache" step.
 */
public interface VehicleCatalogChangeRelay {

    void publish();
}
