package com.cars.account;

/** Reasons self-service account deletion is blocked until the process is finished. */
public enum AccountDeleteBlockReason {
    LISTINGS,
    BUSINESS_APPLICATION,
    SALON_REVIEW,
    PROFILE_CHANGE
}
