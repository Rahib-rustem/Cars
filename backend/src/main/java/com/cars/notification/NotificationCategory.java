package com.cars.notification;

public enum NotificationCategory {
    CAR_APPROVED,
    CAR_REJECTED,
    CAR_SOLD,
    INQUIRY_RECEIVED,
    INQUIRY_REPLIED,
    DEALER_VERIFIED,
    DEALER_VERIFICATION_REJECTED,
    DEALER_DISABLED,
    SYSTEM,
    MODERATION,
    /** Seller: listing entered moderation queue */
    LISTING_SUBMITTED,
    /** Buyer/dealer: business (showroom/importer) application approved */
    BUSINESS_APPROVED,
    /** Buyer/dealer: business application rejected */
    BUSINESS_REJECTED
}
