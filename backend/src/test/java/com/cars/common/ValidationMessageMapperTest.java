package com.cars.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ValidationMessageMapperTest {

    @Test
    void mapsExplicitValidationKey() {
        assertEquals(
                "validation.required",
                ValidationMessageMapper.toCode("validation.required", "NotBlank")
        );
    }

    @Test
    void mapsBusinessErrorCode() {
        assertEquals(
                "dealer.company_name_required",
                ValidationMessageMapper.toCode("dealer.company_name_required", "DealerCompanyNameRequired")
        );
    }

    @Test
    void mapsHibernateEmailMessage() {
        assertEquals(
                ErrorCode.VALIDATION_EMAIL.getCode(),
                ValidationMessageMapper.toCode("must be a well-formed email address", "Email")
        );
    }

    @Test
    void mapsConstraintCodeWhenMessageMissing() {
        assertEquals(
                ErrorCode.VALIDATION_MIN.getCode(),
                ValidationMessageMapper.toCode(null, "Min")
        );
    }
}
