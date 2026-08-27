package com.cars.car;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class EngineSizeCcTest {

    @Test
    void litersBecomeCc() {
        assertEquals(1600, EngineSizeCc.parse("1.6"));
        assertEquals(2000, EngineSizeCc.parse("2"));
        assertEquals(1600, EngineSizeCc.parse("1,6"));
    }

    @Test
    void cubicCentimetresStayAsIs() {
        assertEquals(1500, EngineSizeCc.parse("1500"));
        assertEquals(3000, EngineSizeCc.parse("3000"));
    }

    @Test
    void invalidInputIsIgnored() {
        assertNull(EngineSizeCc.parse(null));
        assertNull(EngineSizeCc.parse(""));
        assertNull(EngineSizeCc.parse("abc"));
        assertNull(EngineSizeCc.parse("0"));
        assertNull(EngineSizeCc.parse("-1"));
    }
}
