package com.cars.notification;

public enum NotificationCategory {
    CAR_APPROVED,
    CAR_REJECTED,
    CAR_SOLD,
    INQUIRY_RECEIVED,
    INQUIRY_REPLIED,
    DEALER_VERIFIED,
    /** Dealer: a subsequent salon profile edit was approved (already verified — not a first verification) */
    DEALER_PROFILE_CHANGE_APPROVED,
    DEALER_VERIFICATION_REJECTED,
    DEALER_DISABLED,
    SYSTEM,
    MODERATION,
    /** Seller: listing entered moderation queue */
    LISTING_SUBMITTED,
    /** Buyer/dealer: business (Avtosalon) application approved */
    BUSINESS_APPROVED,
    /** Buyer/dealer: business application rejected */
    BUSINESS_REJECTED,
    /** Admin: government customs calculator rates changed, or its API went down / recovered */
    CUSTOMS_RATE_CHANGE,
    /** Dealer: last week's views / phone reveals / inquiries (Monday morning, can be switched off) */
    WEEKLY_REPORT,
    /** Dealer: bulk-import drafts untouched for 53 days — deleted in 7 days */
    LISTING_DRAFT_EXPIRING,
    /** Someone with an account was invited to a salon's team */
    TEAM_INVITATION
}
