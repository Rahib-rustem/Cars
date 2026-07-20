package com.cars.vehicle;

import com.cars.car.FuelType;

import java.util.Locale;
import java.util.Optional;

final class CatalogFuelMapper {

    private CatalogFuelMapper() {}

    static Optional<FuelType> toPlatformFuelType(String sourceName) {
        if (sourceName == null || sourceName.isBlank()) {
            return Optional.empty();
        }
        String normalized = sourceName.trim().toLowerCase(Locale.ROOT);
        return switch (normalized) {
            case "benzin" -> Optional.of(FuelType.GASOLINE);
            case "dizel" -> Optional.of(FuelType.DIESEL);
            case "elektro" -> Optional.of(FuelType.ELECTRIC);
            case "hibrid", "dizel-hibrid" -> Optional.of(FuelType.HYBRID);
            case "plug-in hibrid" -> Optional.of(FuelType.PLUG_IN_HYBRID);
            case "qaz" -> Optional.of(FuelType.LPG);
            case "hidrogen" -> Optional.of(FuelType.CNG);
            default -> Optional.empty();
        };
    }
}
