package com.cars.vehicle;

import com.cars.car.Transmission;

import java.util.Locale;
import java.util.Optional;

final class CatalogTransmissionMapper {

    private CatalogTransmissionMapper() {}

    static Optional<Transmission> toPlatformTransmission(String sourceName) {
        if (sourceName == null || sourceName.isBlank()) {
            return Optional.empty();
        }
        String normalized = sourceName.trim().toLowerCase(Locale.ROOT);
        if (normalized.contains("mexaniki") || normalized.contains("(mt)")) {
            return Optional.of(Transmission.MANUAL);
        }
        if (normalized.contains("variator")) {
            return Optional.of(Transmission.CVT);
        }
        if (normalized.contains("robot")) {
            return Optional.of(Transmission.SEMI_AUTOMATIC);
        }
        if (normalized.contains("avtomat") || normalized.contains("(at)")
                || normalized.contains("dht") || normalized.contains("reduktor")) {
            return Optional.of(Transmission.AUTOMATIC);
        }
        return Optional.empty();
    }
}
