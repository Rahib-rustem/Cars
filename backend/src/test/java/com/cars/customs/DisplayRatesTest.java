package com.cars.customs;

import com.cars.car.PriceCurrency;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class DisplayRatesTest {

    @Test
    void usdAndEurUseTheSitesFixedRates_aznAndNoCurrencyAreUnchanged() {
        assertEquals(new BigDecimal("21760.00"), DisplayRates.toAzn(new BigDecimal("12800"), PriceCurrency.USD));
        assertEquals(new BigDecimal("1850.00"), DisplayRates.toAzn(new BigDecimal("1000"), PriceCurrency.EUR));
        assertEquals(new BigDecimal("28200.00"), DisplayRates.toAzn(new BigDecimal("28200"), PriceCurrency.AZN));
        assertEquals(new BigDecimal("500.00"), DisplayRates.toAzn(new BigDecimal("500"), null));
        assertNull(DisplayRates.toAzn(null, PriceCurrency.USD));
    }
}
