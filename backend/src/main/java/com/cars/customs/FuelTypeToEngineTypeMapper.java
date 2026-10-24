package com.cars.customs;

import com.cars.car.FuelType;

import java.util.Optional;

/**
 * Maps our listing {@link FuelType} to the government calculator's {@code engineType}.
 *
 * <p>Values confirmed by probing calAutoDutyv2 on 2026-10-17 (the government publishes no
 * enum list; invalid values return HTTP 200 with body code 422 "Mühərrik növü düzgün daxil
 * edilməyib"). Accepted: Petrol, Diesel, Gas, Electric, HybridPetrol, HybridDiesel,
 * MildHybridPetrol (case-insensitive). Their 14-entry dropdown also has plug-in-hybrid and
 * gas-combo variants, but no tried spelling was accepted — see approximations below.
 *
 * <p>Our enum is coarser than theirs, so some mappings are approximations:
 * <ul>
 *   <li>HYBRID → HybridPetrol (we don't record whether the hybrid's ICE is petrol or diesel;
 *       petrol is by far the common case).</li>
 *   <li>PLUG_IN_HYBRID → HybridPetrol (their plug-in value could not be resolved).</li>
 *   <li>LPG and CNG → Gas (they have one gas bucket).</li>
 * </ul>
 */
final class FuelTypeToEngineTypeMapper {

    private FuelTypeToEngineTypeMapper() {}

    static Optional<String> map(FuelType fuelType) {
        if (fuelType == null) {
            return Optional.empty();
        }
        return Optional.of(switch (fuelType) {
            case GASOLINE -> "Petrol";
            case DIESEL -> "Diesel";
            case ELECTRIC -> "Electric";
            case HYBRID, PLUG_IN_HYBRID -> "HybridPetrol";
            case LPG, CNG -> "Gas";
        });
    }
}
