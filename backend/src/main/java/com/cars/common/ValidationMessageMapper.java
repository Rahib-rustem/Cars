package com.cars.common;

import org.springframework.validation.ObjectError;

final class ValidationMessageMapper {

    private ValidationMessageMapper() {}

    static String toCode(String defaultMessage, String constraintCode) {
        if (defaultMessage != null && defaultMessage.contains(".") && !defaultMessage.contains(" ")) {
            return defaultMessage;
        }
        if (defaultMessage != null && defaultMessage.startsWith("validation.")) {
            return defaultMessage;
        }
        if (defaultMessage != null) {
            return switch (defaultMessage) {
                case "must not be blank", "must not be null", "must not be empty" -> ErrorCode.VALIDATION_REQUIRED.getCode();
                case "must be a well-formed email address" -> ErrorCode.VALIDATION_EMAIL.getCode();
                case "Password must be at least 8 characters" -> ErrorCode.VALIDATION_PASSWORD_MIN.getCode();
                case "Invalid phone number" -> ErrorCode.VALIDATION_PHONE.getCode();
                case "At least one photo is required", "validation.photos_required" -> ErrorCode.VALIDATION_PHOTOS_REQUIRED.getCode();
                default -> mapByConstraint(constraintCode, defaultMessage);
            };
        }
        return mapByConstraint(constraintCode, null);
    }

    private static String mapByConstraint(String constraintCode, String defaultMessage) {
        if (defaultMessage != null) {
            if (defaultMessage.contains("must be greater than or equal to")
                    || defaultMessage.contains("must be greater than")) {
                return ErrorCode.VALIDATION_MIN.getCode();
            }
            if (defaultMessage.contains("must be less than or equal to")
                    || defaultMessage.contains("must be less than")) {
                return ErrorCode.VALIDATION_MAX.getCode();
            }
            if (defaultMessage.contains("size must be between")) {
                return defaultMessage.contains("8") && defaultMessage.contains("characters")
                        ? ErrorCode.VALIDATION_PASSWORD_MIN.getCode()
                        : ErrorCode.VALIDATION_SIZE_MAX.getCode();
            }
            if (defaultMessage.contains("must be positive")) {
                return ErrorCode.VALIDATION_POSITIVE.getCode();
            }
        }
        return switch (constraintCode) {
            case "NotBlank", "NotNull", "NotEmpty" -> ErrorCode.VALIDATION_REQUIRED.getCode();
            case "Email" -> ErrorCode.VALIDATION_EMAIL.getCode();
            case "Min", "DecimalMin" -> ErrorCode.VALIDATION_MIN.getCode();
            case "Max", "DecimalMax" -> ErrorCode.VALIDATION_MAX.getCode();
            case "Positive", "PositiveOrZero" -> ErrorCode.VALIDATION_POSITIVE.getCode();
            case "Pattern" -> ErrorCode.VALIDATION_PATTERN.getCode();
            case "Size" -> ErrorCode.VALIDATION_PASSWORD_MIN.getCode();
            default -> ErrorCode.VALIDATION_FAILED.getCode();
        };
    }
}
