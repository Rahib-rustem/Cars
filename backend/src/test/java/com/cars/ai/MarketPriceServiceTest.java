package com.cars.ai;

import com.cars.ai.MarketPriceService.MarketPosition;
import com.cars.car.Car;
import com.cars.car.CarStatus;
import com.cars.car.PriceCurrency;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Case IDs: docs/flows/dealer-market-price/CASES.md (MP-U-*). */
class MarketPriceServiceTest {

    private final PriceOutlierService outliers = mock(PriceOutlierService.class);
    private final MarketPriceService service = new MarketPriceService(outliers);

    private static PriceOutlierService.PriceOutlierAssessment median(String value) {
        BigDecimal m = new BigDecimal(value);
        return new PriceOutlierService.PriceOutlierAssessment(true, false, 12, m,
                m.multiply(new BigDecimal("0.35")), m.multiply(new BigDecimal("3")), PriceCurrency.USD, false);
    }

    private static Car car(long id, String price, CarStatus status) {
        return Car.builder().id(id).price(new BigDecimal(price)).priceCurrency(PriceCurrency.USD).status(status).build();
    }

    /** MP-U-001: ±10% around the median, boundaries inclusive on the MARKET side. */
    @Test
    void positionBands() {
        BigDecimal m = new BigDecimal("30000");
        assertEquals(MarketPosition.BELOW, MarketPriceService.position(new BigDecimal("26999"), m));
        assertEquals(MarketPosition.MARKET, MarketPriceService.position(new BigDecimal("27000"), m));
        assertEquals(MarketPosition.MARKET, MarketPriceService.position(new BigDecimal("30000"), m));
        assertEquals(MarketPosition.MARKET, MarketPriceService.position(new BigDecimal("33000"), m));
        assertEquals(MarketPosition.ABOVE, MarketPriceService.position(new BigDecimal("33001"), m));
    }

    /** MP-U-002: too few comparables → available=false, no position or median invented. */
    @Test
    void notAvailableWithoutComparables() {
        when(outliers.assess(any(Car.class))).thenReturn(PriceOutlierService.PriceOutlierAssessment.notAvailable());
        MarketPriceService.MarketPrice result = service.forListing(car(1, "30000", CarStatus.ACTIVE));
        assertFalse(result.available());
        assertNull(result.position());
        assertNull(result.median());
    }

    /** MP-U-003: only live listings get a position. */
    @Test
    void nonActiveListingsGetNothing() {
        for (CarStatus status : CarStatus.values()) {
            if (status == CarStatus.ACTIVE) continue;
            assertNull(service.forListing(car(2, "30000", status)), status.name());
        }
        verify(outliers, times(0)).assess(any(Car.class));
    }

    /** MP-U-004: cached for 6 h; a price or currency change, or expiry, recomputes. */
    @Test
    void cacheResetsOnPriceChangeAndExpiry() {
        when(outliers.assess(any(Car.class))).thenReturn(median("30000"));
        Instant t0 = Instant.parse("2026-11-05T08:00:00Z");
        service.setClock(Clock.fixed(t0, ZoneOffset.UTC));

        Car car = car(3, "30000", CarStatus.ACTIVE);
        assertEquals(MarketPosition.MARKET, service.forListing(car).position());
        assertEquals(MarketPosition.MARKET, service.forListing(car).position());
        verify(outliers, times(1)).assess(any(Car.class));

        car.setPrice(new BigDecimal("20000"));
        MarketPriceService.MarketPrice cheaper = service.forListing(car);
        assertTrue(cheaper.available());
        assertEquals(MarketPosition.BELOW, cheaper.position());
        verify(outliers, times(2)).assess(any(Car.class));

        car.setPriceCurrency(PriceCurrency.AZN);
        service.forListing(car);
        verify(outliers, times(3)).assess(any(Car.class));

        service.setClock(Clock.fixed(t0.plus(MarketPriceService.CACHE_TTL).plusSeconds(1), ZoneOffset.UTC));
        service.forListing(car);
        verify(outliers, times(4)).assess(any(Car.class));
    }
}
