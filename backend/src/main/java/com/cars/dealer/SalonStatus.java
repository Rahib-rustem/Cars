package com.cars.dealer;

public enum SalonStatus {
    /** No salon application yet */
    NONE,
    /** Dealer is editing before first submit */
    DRAFT,
    /** Waiting for admin approval (first time) */
    PENDING_REVIEW,
    /** Admin approved; dealer can activate */
    READY,
    /** Public catalog + Salon badge */
    ACTIVE
}
