package com.cars.common;

import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

/**
 * LegacyErrorMapper builds its regex Patterns in a static initializer. An invalid pattern
 * throws PatternSyntaxException from <clinit>, which permanently breaks the class for the
 * rest of the JVM's life (ExceptionInInitializerError on every later reference) — including
 * from GlobalExceptionHandler itself, turning every IllegalArgumentException anywhere in the
 * app into a raw 500 instead of a mapped error response. Merely referencing the class here
 * is enough to catch a broken pattern; the assertions confirm the intended matches still work.
 */
class LegacyErrorMapperTest {

    @Test
    void fromMessage_roleDeleteAssigned_singularAndPluralWithUserList() {
        assertEquals(ErrorCode.ROLE_CANNOT_DELETE_ASSIGNED,
                LegacyErrorMapper.fromMessage("Cannot delete role because it is assigned to 1 admin user(s)"));
        assertEquals(ErrorCode.ROLE_CANNOT_DELETE_ASSIGNED,
                LegacyErrorMapper.fromMessage(
                        "Cannot delete role because it is assigned to 3 admin user(s): alice, bob"));
    }

    @Test
    void paramsForMessage_roleDeleteAssigned_extractsCountAndUsers() {
        Map<String, Object> params = LegacyErrorMapper.paramsForMessage(
                "Cannot delete role because it is assigned to 3 admin user(s): alice, bob");

        assertEquals("3", params.get("count"));
        assertEquals("alice, bob", params.get("users"));
    }

    @Test
    void fromMessage_unknownMessage_returnsNull() {
        assertNull(LegacyErrorMapper.fromMessage("Some unmapped message"));
    }
}
