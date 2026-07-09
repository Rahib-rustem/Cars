package com.cars.common;

/** i18n keys returned in {@code ValidationErrorResponse.errors} — mapped on the frontend under {@code error.*}. */
public final class ValidationMessages {

    private ValidationMessages() {}

    public static final String REQUIRED = "validation.required";
    public static final String EMAIL = "validation.email";
    public static final String PASSWORD_MIN = "validation.password_min";
    public static final String PHONE = "validation.phone";
    public static final String PHOTOS_REQUIRED = "validation.photos_required";
    public static final String MIN = "validation.min";
    public static final String MAX = "validation.max";
    public static final String SIZE_MAX = "validation.size_max";
    public static final String POSITIVE = "validation.positive";
    public static final String PATTERN = "validation.pattern";
    public static final String COMPANY_NAME_REQUIRED = "dealer.company_name_required";
}
