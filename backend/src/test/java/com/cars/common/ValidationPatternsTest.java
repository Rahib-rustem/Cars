package com.cars.common;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ValidationPatternsTest {

    @ParameterizedTest
    @ValueSource(strings = {
            // +994, one number per real operator prefix
            "+994501234567", // Azercell
            "+994511234567", // Azercell
            "+994551234567", // Bakcell
            "+994991234567", // Bakcell
            "+994701234567", // Nar Mobile
            "+994771234567", // Nar Mobile
            // 994 without leading +
            "994501234567",
            // Local format with leading 0
            "0501234567",
            // Local format, no leading 0
            "501234567",
    })
    void realAzMobileNumbers_match(String phone) {
        assertTrue(phone.matches(ValidationPatterns.AZ_MOBILE_PHONE), phone + " should be a valid AZ mobile number");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "+994121234567",   // 012xx is a Baku landline prefix, not mobile
            "+994601234567",   // not an issued mobile prefix
            "+9945012345",     // too short (5 subscriber digits instead of 7)
            "+99450123456789", // too long
            "+15012345678",    // wrong country code
            "994",             // just the country code
            "",
            "abcdefghij",
            "+994 50 123 45 67", // spaces not accepted (frontend must strip before submit)
    })
    void nonMobileOrMalformedNumbers_doNotMatch(String phone) {
        assertFalse(phone.matches(ValidationPatterns.AZ_MOBILE_PHONE), phone + " should be rejected");
    }
}
