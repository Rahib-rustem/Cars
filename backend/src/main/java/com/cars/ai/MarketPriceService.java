package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarStatus;
import com.cars.car.PriceCurrency;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Where a dealer's live listing sits against the market — shown only on the dealer's own
 * "Elanlarım" list, never on a public or buyer response.
 *
 * <p>Same comparables and median as {@link PriceOutlierService} (same make/model/year/condition/
 * currency, regional first, nationwide below 5 comparables). The outlier bounds there
 * (0.35× / 3× median) are fraud thresholds, far too wide to say "cheap" or "expensive", so the
 * position here is ±{@value #MARKET_BAND_PERCENT}% around the median.
 *
 * <p>Results are cached per listing for 6 hours and dropped as soon as the listing's price or
 * currency changes.
 */
@Service
@RequiredArgsConstructor
public class MarketPriceService {

    public static final int MARKET_BAND_PERCENT = 10;
    static final Duration CACHE_TTL = Duration.ofHours(6);
    private static final int MAX_CACHE_ENTRIES = 20_000;
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final PriceOutlierService priceOutlierService;
    private final Map<Long, CacheEntry> cache = new ConcurrentHashMap<>();
    private Clock clock = Clock.systemUTC();

    public enum MarketPosition { BELOW, MARKET, ABOVE }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record MarketPrice(
            boolean available,
            MarketPosition position,
            BigDecimal median,
            Long comparableCount,
            PriceCurrency currency
    ) {
        static final MarketPrice NOT_AVAILABLE = new MarketPrice(false, null, null, null, null);
    }

    /** Only ACTIVE listings get a position; every other status answers {@code null} (field absent). */
    public MarketPrice forListing(Car car) {
        if (car == null || car.getId() == null || car.getStatus() != CarStatus.ACTIVE) {
            return null;
        }
        Instant now = clock.instant();
        CacheEntry hit = cache.get(car.getId());
        if (hit != null && hit.matches(car) && hit.computedAt.plus(CACHE_TTL).isAfter(now)) {
            return hit.value;
        }
        MarketPrice value = compute(car);
        if (cache.size() >= MAX_CACHE_ENTRIES) {
            cache.clear();
        }
        cache.put(car.getId(), new CacheEntry(car.getPrice(), car.getPriceCurrency(), now, value));
        return value;
    }

    private MarketPrice compute(Car car) {
        PriceOutlierService.PriceOutlierAssessment a = priceOutlierService.assess(car);
        if (!a.available() || a.median() == null || a.median().signum() <= 0) {
            return MarketPrice.NOT_AVAILABLE;
        }
        return new MarketPrice(true, position(car.getPrice(), a.median()), a.median(),
                a.comparableCount(), a.currency());
    }

    /** Exact, no rounding: price·100 against median·(100 ± band). */
    static MarketPosition position(BigDecimal price, BigDecimal median) {
        BigDecimal scaledPrice = price.multiply(HUNDRED);
        if (scaledPrice.compareTo(median.multiply(BigDecimal.valueOf(100 - MARKET_BAND_PERCENT))) < 0) return MarketPosition.BELOW;
        if (scaledPrice.compareTo(median.multiply(BigDecimal.valueOf(100 + MARKET_BAND_PERCENT))) > 0) return MarketPosition.ABOVE;
        return MarketPosition.MARKET;
    }

    void setClock(Clock clock) {
        this.clock = clock;
    }

    private record CacheEntry(BigDecimal price, PriceCurrency currency, Instant computedAt, MarketPrice value) {
        boolean matches(Car car) {
            return car.getPrice() != null && price != null && price.compareTo(car.getPrice()) == 0
                    && Objects.equals(currency, car.getPriceCurrency());
        }
    }
}
