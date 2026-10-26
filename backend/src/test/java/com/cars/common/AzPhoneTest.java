package com.cars.common;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class AzPhoneTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "+994501234567", "994501234567", "0501234567", "501234567",
            "+994 50 123 45 67", "(050) 123-45-67", "+994-50-123-45-67",
    })
    void everySpellingOfOneNumberBecomesOne(String raw) {
        assertEquals("+994501234567", AzPhone.normalize(raw));
    }

    @Test
    void somethingThatIsNotAnAzMobileNumberIsLeftAlone() {
        assertEquals("12345", AzPhone.normalize("12345"));
        assertEquals("+4915112345678", AzPhone.normalize("+4915112345678"));
        assertNull(AzPhone.normalize(null));
    }
}
