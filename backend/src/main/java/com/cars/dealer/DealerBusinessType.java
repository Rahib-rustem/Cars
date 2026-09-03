package com.cars.dealer;

/**
 * Every business on the platform is an Avtosalon. Inside that, a dealer is either a
 * <b>Diler</b> (plain showroom) or a <b>Distributor</b> ({@code Dealer.officialRepresentative}
 * with OFFICIAL_REPRESENTATIVE brand grants). This single-value enum is the anchor for a
 * future {@code primaryType} (DEALER / SERVICE / STORE / RENTAL).
 */
public enum DealerBusinessType {
    SHOWROOM
}
