package com.cars.report;

/** Canned report reasons shown as picker options in web/mobile — OTHER is the only
 * one that requires the free-text message to be non-blank (see ListingReportService). */
public enum ListingReportReason {
    SPAM,
    MISLEADING_PRICE,
    ALREADY_SOLD,
    FRAUD,
    INAPPROPRIATE_CONTENT,
    DUPLICATE_LISTING,
    WRONG_CATEGORY,
    OTHER
}
