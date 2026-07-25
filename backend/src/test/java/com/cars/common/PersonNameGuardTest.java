package com.cars.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PersonNameGuardTest {

    @Test
    void allowsNormalNames() {
        assertFalse(PersonNameGuard.isProfane("Rahib"));
        assertFalse(PersonNameGuard.isProfane("Rahib Məmmədov"));
        assertFalse(PersonNameGuard.isProfane("Алиев"));
    }

    @Test
    void blocksObviousInsults() {
        assertTrue(PersonNameGuard.isProfane("fuck you"));
        assertTrue(PersonNameGuard.isProfane("сука"));
        assertThrows(ApiException.class, () -> PersonNameGuard.assertClean("amciq"));
    }
}
