package com.cars.common.validation;

import com.cars.user.Role;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class DealerCompanyNameRequiredValidator implements ConstraintValidator<DealerCompanyNameRequired, HasRoleAndCompanyName> {

    @Override
    public boolean isValid(HasRoleAndCompanyName value, ConstraintValidatorContext context) {
        if (value == null || value.getRole() != Role.DEALER) {
            return true;
        }
        String companyName = value.getCompanyName();
        if (companyName != null && !companyName.isBlank()) {
            return true;
        }
        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
                .addPropertyNode("companyName")
                .addConstraintViolation();
        return false;
    }
}
