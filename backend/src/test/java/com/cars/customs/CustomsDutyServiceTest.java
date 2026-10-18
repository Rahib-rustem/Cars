package com.cars.customs;

import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CustomsDutyServiceTest {

    private static final ZoneId BAKU = ZoneId.of("Asia/Baku");
    private static final Clock FIXED = Clock.fixed(Instant.parse("2026-10-17T08:00:00Z"), BAKU);

    private final CustomsDutyGovApiClient client = mock(CustomsDutyGovApiClient.class);
    private final CustomsDutyService service =
            new CustomsDutyService(client, true, new BigDecimal("1.7"), new BigDecimal("1.85"), FIXED);

    private static CustomsDutyGovApiClient.GovDutyResult govResult() {
        return new CustomsDutyGovApiClient.GovDutyResult(
                new BigDecimal("7478.8"), new BigDecimal("34000"), new BigDecimal("1.7"),
                List.of(new DutyLineItem("32", "ƏDV", new BigDecimal("6233.4"))));
    }

    @Test
    void mapsGovernmentResultAndFlagsApproximation() {
        when(client.calculate("Petrol", 2000, "01.07.2020", new BigDecimal("20000.00"), CustomsOrigin.OTHER))
                .thenReturn(Optional.of(govResult()));

        CustomsDutyEstimate est = service.estimate(FuelType.GASOLINE, 2000, 2020,
                new BigDecimal("20000"), PriceCurrency.USD).orElseThrow();

        assertEquals(0, new BigDecimal("7478.8").compareTo(est.totalAzn()));
        assertEquals(0, new BigDecimal("34000").compareTo(est.customsValueAzn()));
        assertEquals(1, est.lineItems().size());
        assertTrue(est.approximateYear());
        assertEquals(LocalDate.of(2026, 10, 17), est.calculatedAt().toLocalDate());
    }

    @Test
    void listingsUseOtherCountriesOrigin_publicCalculatorCanChooseFreeTrade() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(govResult()));

        service.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD);
        verify(client).calculate(anyString(), anyInt(), anyString(), any(), eq(CustomsOrigin.OTHER));

        service.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD, CustomsOrigin.FREE_TRADE);
        verify(client).calculate(anyString(), anyInt(), anyString(), any(), eq(CustomsOrigin.FREE_TRADE));

        service.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD, null);
        verify(client, org.mockito.Mockito.times(2))
                .calculate(anyString(), anyInt(), anyString(), any(), eq(CustomsOrigin.OTHER));
    }

    @Test
    void aznPriceConvertedToUsdAtPeg() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(govResult()));

        service.estimate(FuelType.DIESEL, 1600, 2019, new BigDecimal("34000"), PriceCurrency.AZN);

        verify(client).calculate(eq("Diesel"), eq(1600), eq("01.07.2019"), eq(new BigDecimal("20000.00")), eq(CustomsOrigin.OTHER));
    }

    @Test
    void eurPriceConvertedThroughAzn() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(govResult()));

        // 10000 EUR × 1.85 = 18500 AZN ÷ 1.7 = 10882.35 USD
        service.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("10000"), PriceCurrency.EUR);

        verify(client).calculate(eq("Petrol"), eq(2000), anyString(), eq(new BigDecimal("10882.35")), eq(CustomsOrigin.OTHER));
    }

    @Test
    void nullCurrencyTreatedAsAzn() {
        assertEquals(new BigDecimal("20000.00"), service.toUsd(new BigDecimal("34000"), null));
    }

    @Test
    void electricAllowedWithoutEngineSize() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(govResult()));

        assertTrue(service.estimate(FuelType.ELECTRIC, null, 2024, new BigDecimal("30000"), PriceCurrency.USD).isPresent());
        verify(client).calculate(eq("Electric"), eq(0), anyString(), any(), eq(CustomsOrigin.OTHER));
    }

    @Test
    void combustionWithoutEngineSizeIsUnknown() {
        assertFalse(service.estimate(FuelType.GASOLINE, null, 2020, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
        assertFalse(service.estimate(FuelType.GASOLINE, 0, 2020, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
        verify(client, never()).calculate(anyString(), anyInt(), anyString(), any(), any());
    }

    @Test
    void missingRequiredInputsAreUnknown() {
        assertFalse(service.estimate(null, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
        assertFalse(service.estimate(FuelType.GASOLINE, 2000, null, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
        assertFalse(service.estimate(FuelType.GASOLINE, 2000, 2020, null, PriceCurrency.USD).isPresent());
        assertFalse(service.estimate(FuelType.GASOLINE, 2000, 2020, BigDecimal.ZERO, PriceCurrency.USD).isPresent());
        verify(client, never()).calculate(anyString(), anyInt(), anyString(), any(), any());
    }

    @Test
    void governmentFailureIsUnknownNotZero() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.empty());

        assertFalse(service.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
    }

    @Test
    void disabledNeverCallsGovernment() {
        CustomsDutyService off = new CustomsDutyService(client, false, new BigDecimal("1.7"), new BigDecimal("1.85"), FIXED);

        assertFalse(off.estimate(FuelType.GASOLINE, 2000, 2020, new BigDecimal("20000"), PriceCurrency.USD).isPresent());
        verify(client, never()).calculate(anyString(), anyInt(), anyString(), any(), any());
    }

    @Test
    void currentYearCarBeforeJulyUsesToday() {
        when(client.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(govResult()));
        Clock march = Clock.fixed(Instant.parse("2026-03-10T08:00:00Z"), BAKU);
        CustomsDutyService s = new CustomsDutyService(client, true, new BigDecimal("1.7"), new BigDecimal("1.85"), march);

        s.estimate(FuelType.GASOLINE, 2000, 2026, new BigDecimal("20000"), PriceCurrency.USD);

        verify(client).calculate(anyString(), anyInt(), eq("10.03.2026"), any(), eq(CustomsOrigin.OTHER));
    }

    @ParameterizedTest
    @EnumSource(FuelType.class)
    void everyFuelTypeHasAGovernmentMapping(FuelType fuelType) {
        assertTrue(FuelTypeToEngineTypeMapper.map(fuelType).isPresent(),
                "add a mapping for " + fuelType + " in FuelTypeToEngineTypeMapper");
    }

    @Test
    void fuelTypeMappingMatchesConfirmedGovernmentValues() {
        assertEquals("Petrol", FuelTypeToEngineTypeMapper.map(FuelType.GASOLINE).orElseThrow());
        assertEquals("Diesel", FuelTypeToEngineTypeMapper.map(FuelType.DIESEL).orElseThrow());
        assertEquals("Electric", FuelTypeToEngineTypeMapper.map(FuelType.ELECTRIC).orElseThrow());
        assertEquals("HybridPetrol", FuelTypeToEngineTypeMapper.map(FuelType.HYBRID).orElseThrow());
        assertEquals("HybridPetrol", FuelTypeToEngineTypeMapper.map(FuelType.PLUG_IN_HYBRID).orElseThrow());
        assertEquals("Gas", FuelTypeToEngineTypeMapper.map(FuelType.LPG).orElseThrow());
        assertEquals("Gas", FuelTypeToEngineTypeMapper.map(FuelType.CNG).orElseThrow());
        assertFalse(FuelTypeToEngineTypeMapper.map(null).isPresent());
    }

    @Test
    void issueDateIsMidYear() {
        assertEquals("01.07.2018", IssueDateApproximator.approximate(2018, LocalDate.of(2026, 10, 17)));
        assertEquals("01.07.2026", IssueDateApproximator.approximate(2026, LocalDate.of(2026, 7, 1)));
        assertEquals("30.06.2026", IssueDateApproximator.approximate(2026, LocalDate.of(2026, 6, 30)));
    }
}
