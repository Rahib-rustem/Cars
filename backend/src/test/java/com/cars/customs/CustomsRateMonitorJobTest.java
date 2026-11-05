package com.cars.customs;

import com.cars.car.CarRepository;
import com.cars.notification.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class CustomsRateMonitorJobTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-10-17T01:00:00Z"), ZoneId.of("Asia/Baku"));

    private final CustomsDutyGovApiClient client = mock(CustomsDutyGovApiClient.class);
    private final CustomsSettingRepository settings = mock(CustomsSettingRepository.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final CarRepository carRepository = mock(CarRepository.class);
    private final CustomsDutyRecalculator recalculator = mock(CustomsDutyRecalculator.class);
    private final Map<String, String> store = new HashMap<>();

    private CustomsRateMonitorJob job(boolean customsEnabled, boolean rateCheckEnabled) {
        return new CustomsRateMonitorJob(client, settings, notifications, carRepository, recalculator,
                customsEnabled, rateCheckEnabled, 30, 0, CLOCK);
    }

    @BeforeEach
    void inMemorySettings() {
        when(settings.findById(anyString())).thenAnswer(inv -> {
            String key = inv.getArgument(0);
            return Optional.ofNullable(store.get(key)).map(v -> new CustomsSetting(key, v));
        });
        when(settings.save(any(CustomsSetting.class))).thenAnswer(inv -> {
            CustomsSetting s = inv.getArgument(0);
            store.put(s.getKey(), s.getValue());
            return s;
        });
    }

    private static Optional<CustomsDutyGovApiClient.GovDutyResult> result(String total, String vat, String usd) {
        return Optional.of(new CustomsDutyGovApiClient.GovDutyResult(
                new BigDecimal(total), new BigDecimal("34000"), new BigDecimal(usd),
                List.of(new DutyLineItem("32", "ƏDV", new BigDecimal(vat)),
                        new DutyLineItem("30", "Aksiz", new BigDecimal("600")))));
    }

    private void everyBenchmarkReturns(Optional<CustomsDutyGovApiClient.GovDutyResult> r) {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(r);
    }

    @Test
    void firstRun_storesBaselineSilently() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));

        job(true, true).runBenchmarks();

        assertEquals(CustomsRateMonitorJob.BENCHMARKS.size() + 2, store.size()); // benchmarks + usd + status
        verify(notifications, never()).customsRateChangeAlert(anyList());
        verify(notifications, never()).customsApiStatusAlert(anyBoolean(), any());
    }

    @Test
    void unchangedRun_noAlert() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();

        job.runBenchmarks();

        verify(notifications, never()).customsRateChangeAlert(anyList());
    }

    @Test
    void trailingZerosAreNotAChange() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();
        everyBenchmarkReturns(result("7478.80", "6233.40", "1.70"));

        job.runBenchmarks();

        verify(notifications, never()).customsRateChangeAlert(anyList());
    }

    @Test
    @SuppressWarnings("unchecked")
    void changedTotal_alertsAdminsAndMarksEstimatesStale() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();
        everyBenchmarkReturns(result("8100.0", "6855.6", "1.7"));

        job.runBenchmarks();

        ArgumentCaptor<List<String>> changes = ArgumentCaptor.forClass(List.class);
        verify(notifications).customsRateChangeAlert(changes.capture());
        assertEquals(CustomsRateMonitorJob.BENCHMARKS.size(), changes.getValue().size());
        assertTrue(changes.getValue().get(0).contains("7478.8 → 8100 AZN"), changes.getValue().get(0));
        assertEquals(LocalDateTime.now(CLOCK).toString(), store.get(CustomsRateMonitorJob.KEY_RATES_CHANGED_AT));
    }

    @Test
    @SuppressWarnings("unchecked")
    void changeInOneLineWithSameTotal_stillDetected() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();
        // Same total, but the government reshuffled VAT vs. something else.
        everyBenchmarkReturns(Optional.of(new CustomsDutyGovApiClient.GovDutyResult(
                new BigDecimal("7478.8"), new BigDecimal("34000"), new BigDecimal("1.7"),
                List.of(new DutyLineItem("32", "ƏDV", new BigDecimal("6133.4")),
                        new DutyLineItem("30", "Aksiz", new BigDecimal("700"))))));

        job.runBenchmarks();

        verify(notifications).customsRateChangeAlert(anyList());
    }

    @Test
    @SuppressWarnings("unchecked")
    void usdCourseChange_alerts() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();
        // Line items identical, only the rate moved (unrealistic for a peg, but it is the signal).
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.75"));

        job.runBenchmarks();

        ArgumentCaptor<List<String>> changes = ArgumentCaptor.forClass(List.class);
        verify(notifications).customsRateChangeAlert(changes.capture());
        assertEquals(List.of("USD məzənnəsi: 1.7 → 1.75"), changes.getValue());
    }

    @Test
    void apiDown_alertsOnceThenRecoveryAlertsOnce() {
        everyBenchmarkReturns(Optional.empty());
        CustomsRateMonitorJob job = job(true, true);

        job.runBenchmarks();
        job.runBenchmarks();
        job.runBenchmarks();

        verify(notifications, times(1)).customsApiStatusAlert(eq(true), any());
        assertEquals("down", store.get(CustomsRateMonitorJob.KEY_API_STATUS));

        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        job.runBenchmarks();
        job.runBenchmarks();

        verify(notifications, times(1)).customsApiStatusAlert(eq(false), any());
        assertEquals("ok", store.get(CustomsRateMonitorJob.KEY_API_STATUS));
    }

    @Test
    void partialOutage_isNotADownAlert_andDoesNotWipeBaselines() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));
        CustomsRateMonitorJob job = job(true, true);
        job.runBenchmarks();
        String baseline = store.get(CustomsRateMonitorJob.KEY_BENCHMARK_PREFIX + "petrol-1300-old");
        when(client.calculate(eq("Petrol"), eq(1300), anyString(), any(), eq(CustomsOrigin.OTHER))).thenReturn(Optional.empty());

        job.runBenchmarks();

        verify(notifications, never()).customsApiStatusAlert(anyBoolean(), any());
        verify(notifications, never()).customsRateChangeAlert(anyList());
        assertEquals(baseline, store.get(CustomsRateMonitorJob.KEY_BENCHMARK_PREFIX + "petrol-1300-old"));
    }

    @Test
    void benchmarksHoldAgeConstant() {
        everyBenchmarkReturns(result("7478.8", "6233.4", "1.7"));

        job(true, true).runBenchmarks();

        verify(client).calculate(eq("Petrol"), eq(1300), eq("17.10.2018"), any(), eq(CustomsOrigin.OTHER)); // 8 years before 2026-10-17
        verify(client).calculate(eq("Electric"), eq(0), eq("17.10.2026"), any(), eq(CustomsOrigin.OTHER));
    }

    @Test
    void disabledFlags_doNothing() {
        job(false, true).checkRates();
        job(true, false).checkRates();
        job(false, false).recomputeStale();

        verifyNoInteractions(client, notifications, carRepository, recalculator);
    }

    @Test
    void recompute_retriesMissingAndStaleListings() {
        store.put(CustomsRateMonitorJob.KEY_RATES_CHANGED_AT, "2026-10-17T05:00");
        when(carRepository.findByOrderIdsNeedingCustomsDuty(LocalDateTime.parse("2026-10-17T05:00"), 30))
                .thenReturn(List.of(11L, 12L));
        when(recalculator.recalculate(11L)).thenReturn(true);

        job(true, false).recomputeStale();

        verify(recalculator).recalculate(11L);
        verify(recalculator).recalculate(12L);
    }

    @Test
    void recompute_withoutAnyRateChange_onlyPicksMissing() {
        when(carRepository.findByOrderIdsNeedingCustomsDuty(any(), anyInt())).thenReturn(List.of());

        job(true, false).recomputeStale();

        verify(carRepository).findByOrderIdsNeedingCustomsDuty(LocalDateTime.of(1970, 1, 1, 0, 0), 30);
    }
}
