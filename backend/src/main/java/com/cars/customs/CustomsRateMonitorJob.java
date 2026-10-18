package com.cars.customs;

import com.cars.car.CarRepository;
import com.cars.notification.NotificationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Watches the government calculator for rule changes. The State Customs Committee publishes
 * no rate table to diff, only the calculator — so a fixed set of benchmark cars is priced
 * every day and compared with the previous run's full breakdown.
 *
 * <p>Benchmarks keep vehicle <em>age</em> constant (issue date = today − N years, exact day),
 * not model year: with a fixed year the car ages, crosses an age bracket, and the figure
 * changes with no rule change behind it — a false alert.
 *
 * <p>Outcomes:
 * <ul>
 *   <li>Any benchmark breakdown or the USD rate differs → admins alerted, new baseline stored,
 *       and every stored by-order estimate is marked stale for {@link #recomputeStale}.</li>
 *   <li>Every benchmark fails (API down, blocking us, or its request format changed) → one
 *       admin alert on the transition to down, one on recovery; never once per day.</li>
 *   <li>First run (no baseline yet) → baseline stored silently.</li>
 * </ul>
 */
@Component
@Slf4j
public class CustomsRateMonitorJob {

    // v2 (2026-10-18): benchmarks switched from the free-trade origin (import duty always 0) to
    // OTHER; a fresh key prefix re-baselines silently instead of alerting admins about a "change".
    static final String KEY_BENCHMARK_PREFIX = "benchmark:v2:";
    static final String KEY_USD_COURSE = "usd-course";
    static final String KEY_API_STATUS = "api-status";
    static final String KEY_RATES_CHANGED_AT = "rates-changed-at";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");
    private static final BigDecimal BENCHMARK_PRICE_USD = new BigDecimal("20000");

    /** Small/large engine × new/old, plus each fuel bucket the government distinguishes. */
    record Benchmark(String id, String engineType, int engineCc, int ageYears) {}

    static final List<Benchmark> BENCHMARKS = List.of(
            new Benchmark("petrol-1300-new", "Petrol", 1300, 0),
            new Benchmark("petrol-1300-old", "Petrol", 1300, 8),
            new Benchmark("petrol-3500-new", "Petrol", 3500, 0),
            new Benchmark("petrol-3500-old", "Petrol", 3500, 8),
            new Benchmark("diesel-2000-mid", "Diesel", 2000, 3),
            new Benchmark("gas-1500-mid", "Gas", 1500, 3),
            new Benchmark("electric-new", "Electric", 0, 0),
            new Benchmark("hybrid-2000-mid", "HybridPetrol", 2000, 5),
            new Benchmark("hybrid-diesel-2000-mid", "HybridDiesel", 2000, 5));

    private final CustomsDutyGovApiClient client;
    private final CustomsSettingRepository settings;
    private final NotificationService notificationService;
    private final CarRepository carRepository;
    private final CustomsDutyRecalculator recalculator;
    private final boolean customsEnabled;
    private final boolean rateCheckEnabled;
    private final int recomputeBatchSize;
    private final long pauseBetweenCallsMs;
    private final Clock clock;

    @Autowired
    public CustomsRateMonitorJob(CustomsDutyGovApiClient client,
                                 CustomsSettingRepository settings,
                                 NotificationService notificationService,
                                 CarRepository carRepository,
                                 CustomsDutyRecalculator recalculator,
                                 @Value("${app.customs.enabled:false}") boolean customsEnabled,
                                 @Value("${app.customs.rate-check.enabled:false}") boolean rateCheckEnabled,
                                 @Value("${app.customs.recompute.batch-size:30}") int recomputeBatchSize,
                                 @Value("${app.customs.recompute.pause-ms:2000}") long pauseBetweenCallsMs) {
        this(client, settings, notificationService, carRepository, recalculator, customsEnabled,
                rateCheckEnabled, recomputeBatchSize, pauseBetweenCallsMs, Clock.systemDefaultZone());
    }

    CustomsRateMonitorJob(CustomsDutyGovApiClient client, CustomsSettingRepository settings,
                          NotificationService notificationService, CarRepository carRepository,
                          CustomsDutyRecalculator recalculator, boolean customsEnabled, boolean rateCheckEnabled,
                          int recomputeBatchSize, long pauseBetweenCallsMs, Clock clock) {
        this.client = client;
        this.settings = settings;
        this.notificationService = notificationService;
        this.carRepository = carRepository;
        this.recalculator = recalculator;
        this.customsEnabled = customsEnabled;
        this.rateCheckEnabled = rateCheckEnabled;
        this.recomputeBatchSize = recomputeBatchSize;
        this.pauseBetweenCallsMs = pauseBetweenCallsMs;
        this.clock = clock;
    }

    @Scheduled(cron = "${app.customs.rate-check.cron:0 0 5 * * *}")
    public void checkRates() {
        if (!customsEnabled || !rateCheckEnabled) {
            return;
        }
        try {
            runBenchmarks();
        } catch (Exception e) {
            log.error("Customs rate monitor aborted: {}", e.getMessage(), e);
        }
    }

    /** Retries estimates missing after an outage and refreshes ones made stale by a rate change. */
    @Scheduled(cron = "${app.customs.recompute.cron:0 20 * * * *}")
    public void recomputeStale() {
        if (!customsEnabled) {
            return;
        }
        try {
            LocalDateTime staleBefore = read(KEY_RATES_CHANGED_AT).map(LocalDateTime::parse)
                    .orElse(LocalDateTime.of(1970, 1, 1, 0, 0));
            List<Long> ids = carRepository.findByOrderIdsNeedingCustomsDuty(staleBefore, recomputeBatchSize);
            int refreshed = 0;
            for (Long id : ids) {
                if (recalculator.recalculate(id)) {
                    refreshed++;
                }
                pause();
            }
            if (!ids.isEmpty()) {
                log.info("Customs recompute: {}/{} by-order listings refreshed", refreshed, ids.size());
            }
        } catch (Exception e) {
            log.error("Customs recompute aborted: {}", e.getMessage(), e);
        }
    }

    void runBenchmarks() {
        LocalDate today = LocalDate.now(clock);
        List<String> changes = new ArrayList<>();
        BigDecimal usdCourse = null;
        int answered = 0;
        for (Benchmark b : BENCHMARKS) {
            Optional<CustomsDutyGovApiClient.GovDutyResult> result = client.calculate(
                    b.engineType(), b.engineCc(), today.minusYears(b.ageYears()).format(DATE), BENCHMARK_PRICE_USD,
                    CustomsOrigin.OTHER);
            pause();
            if (result.isEmpty()) {
                log.warn("Customs benchmark {} got no answer", b.id());
                continue;
            }
            answered++;
            usdCourse = result.get().usdCourse();
            String current = fingerprint(result.get());
            String key = KEY_BENCHMARK_PREFIX + b.id();
            Optional<String> previous = read(key);
            if (previous.isPresent() && !previous.get().equals(current)) {
                changes.add(b.id() + ": " + total(previous.get()) + " → " + total(current) + " AZN");
            }
            write(key, current);
        }

        boolean wasDown = read(KEY_API_STATUS).map("down"::equals).orElse(false);
        if (answered == 0) {
            if (!wasDown) {
                notificationService.customsApiStatusAlert(true, BENCHMARKS.size() + "/" + BENCHMARKS.size() + " sorğu cavabsız");
                write(KEY_API_STATUS, "down");
            }
            return;
        }
        if (wasDown) {
            notificationService.customsApiStatusAlert(false, null);
        }
        write(KEY_API_STATUS, "ok");

        if (usdCourse != null) {
            Optional<String> previousCourse = read(KEY_USD_COURSE);
            String course = usdCourse.stripTrailingZeros().toPlainString();
            if (previousCourse.isPresent() && !previousCourse.get().equals(course)) {
                changes.add("USD məzənnəsi: " + previousCourse.get() + " → " + course);
            }
            write(KEY_USD_COURSE, course);
        }

        if (!changes.isEmpty()) {
            log.warn("Customs rates changed: {}", changes);
            write(KEY_RATES_CHANGED_AT, LocalDateTime.now(clock).toString());
            notificationService.customsRateChangeAlert(changes);
        }
    }

    /** Full breakdown, so a change in any single line (not just the total) is caught. */
    static String fingerprint(CustomsDutyGovApiClient.GovDutyResult r) {
        String lines = r.lineItems().stream()
                .map(l -> l.code() + "=" + l.value().stripTrailingZeros().toPlainString())
                .collect(Collectors.joining(","));
        return "total=" + r.totalAzn().stripTrailingZeros().toPlainString() + "|" + lines;
    }

    private static String total(String fingerprint) {
        int bar = fingerprint.indexOf('|');
        return fingerprint.substring("total=".length(), bar < 0 ? fingerprint.length() : bar);
    }

    private Optional<String> read(String key) {
        return settings.findById(key).map(CustomsSetting::getValue);
    }

    private void write(String key, String value) {
        CustomsSetting s = settings.findById(key).orElseGet(() -> new CustomsSetting(key, value));
        s.setValue(value);
        settings.save(s);
    }

    /** The government endpoint rate-limits bursts ("This request is limited"). */
    private void pause() {
        if (pauseBetweenCallsMs <= 0) {
            return;
        }
        try {
            Thread.sleep(pauseBetweenCallsMs);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
