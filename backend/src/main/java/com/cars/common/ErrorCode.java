package com.cars.common;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    // Auth
    AUTH_INVALID_CREDENTIALS("auth.invalid_credentials"),
    AUTH_ACCOUNT_DISABLED("auth.account_disabled"),
    AUTH_UNAUTHORIZED("auth.unauthorized"),
    AUTH_FORBIDDEN("auth.forbidden"),
    /** Missing or stale CSRF token — not a permission problem; a reload fixes it. */
    AUTH_CSRF_INVALID("auth.csrf_invalid"),
    AUTH_EMAIL_IN_USE("auth.email_in_use"),
    AUTH_RESET_TOKEN_INVALID("auth.reset_token_invalid"),
    AUTH_RESET_TOKEN_EXPIRED("auth.reset_token_expired"),
    AUTH_OTP_INVALID("auth.otp_invalid"),
    AUTH_OTP_EXPIRED("auth.otp_expired"),
    AUTH_OTP_LIMIT_EXCEEDED("auth.otp_limit_exceeded"),
    AUTH_OTP_RATE_LIMIT("auth.otp_rate_limit"),
    AUTH_LOGIN_RATE_LIMIT("auth.login_rate_limit"),
    AUTH_PASSWORD_LOGIN_ADMIN_ONLY("auth.password_login_admin_only"),
    MOBILE_DEVICE_RATE_LIMIT("mobile.device_rate_limit"),
    AUTH_REFRESH_INVALID("auth.refresh_invalid"),
    AUTH_REFRESH_EXPIRED("auth.refresh_expired"),
    AUTH_REFRESH_REUSED("auth.refresh_reused"),
    AUTH_ADMIN_REGISTER_FORBIDDEN("auth.admin_register_forbidden"),
    AUTH_ADMIN_BOOTSTRAP_CLOSED("auth.admin_bootstrap_closed"),
    AUTH_ADMIN_BOOTSTRAP_SECRET_INVALID("auth.admin_bootstrap_secret_invalid"),
    AUTH_USER_NOT_FOUND("auth.user_not_found"),
    /** Self-delete blocked while seller has live or pending listings */
    ACCOUNT_DELETE_BLOCKED("account.delete_blocked"),
    EMAIL_VERIFICATION_NO_EMAIL("email_verification.no_email"),
    EMAIL_VERIFICATION_ALREADY_VERIFIED("email_verification.already_verified"),
    EMAIL_VERIFICATION_RATE_LIMIT("email_verification.rate_limit"),
    EMAIL_VERIFICATION_INVALID("email_verification.invalid"),
    EMAIL_VERIFICATION_EXPIRED("email_verification.expired"),
    EMAIL_VERIFICATION_LIMIT_EXCEEDED("email_verification.limit_exceeded"),

    // Resources
    CAR_NOT_FOUND("car.not_found"),
    DEALER_NOT_FOUND("dealer.not_found"),
    USER_NOT_FOUND("user.not_found"),
    INQUIRY_NOT_FOUND("inquiry.not_found"),
    /** Cannot send until the other party replies */
    INQUIRY_AWAITING_REPLY("inquiry.awaiting_reply"),
    /** Seller cannot inquire on their own listing */
    INQUIRY_OWN_LISTING("inquiry.own_listing"),
    FAVORITE_NOT_FOUND("favorite.not_found"),
    FAVORITES_LIMIT_REACHED("favorite.limit_reached"),
    LISTING_REPORT_NOT_FOUND("listing_report.not_found"),
    LISTING_ALREADY_REPORTED("listing_report.already_reported"),
    LISTING_REPORT_MESSAGE_REQUIRED("listing_report.message_required"),
    MEDIA_NOT_FOUND("media.not_found"),
    ROLE_NOT_FOUND("role.not_found"),
    ADMIN_USER_NOT_FOUND("admin_user.not_found"),
    VERIFICATION_NOT_FOUND("verification.not_found"),
    RESOURCE_NOT_FOUND("resource.not_found"),
    CONTENT_PAGE_NOT_FOUND("content.page_not_found"),
    CONTENT_PAGE_INVALID("content.page_invalid"),
    CONTENT_PAGE_ALREADY_EXISTS("content.page_already_exists"),
    CONTENT_STATUS_INVALID("content.status_invalid"),
    CONTENT_LOCALE_INVALID("content.locale_invalid"),
    CONTENT_INVALID_JSON("content.invalid_json"),
    CONTENT_REVISION_NOT_FOUND("content.revision_not_found"),
    CONTENT_REVISION_MISMATCH("content.revision_mismatch"),
    SETTING_NOT_FOUND("setting.not_found"),

    // Validation / request
    VALIDATION_FAILED("validation.failed"),
    VALIDATION_REQUIRED("validation.required"),
    VALIDATION_EMAIL("validation.email"),
    VALIDATION_PASSWORD_MIN("validation.password_min"),
    VALIDATION_PHONE("validation.phone"),
    VALIDATION_PHOTOS_REQUIRED("validation.photos_required"),
    VALIDATION_MIN("validation.min"),
    VALIDATION_MAX("validation.max"),
    VALIDATION_SIZE_MAX("validation.size_max"),
    VALIDATION_POSITIVE("validation.positive"),
    VALIDATION_PATTERN("validation.pattern"),
    /** Person name contains insult / spam */
    VALIDATION_NAME_PROFANE("validation.name_profane"),
    REQUEST_BODY_INVALID("request.body_invalid"),
    DEALER_ID_REQUIRED("dealer.id_required"),
    COMPANY_NAME_REQUIRED("dealer.company_name_required"),

    // Listings / media
    LISTING_NOT_OWNED("listing.not_owned"),
    ANALYTICS_RANGE_INVALID("analytics.range_invalid"),
    LISTING_BULK_PRICE_INVALID("listing.bulk_price_invalid"),
    IMPORT_FILE_EMPTY("import.file_empty"),
    IMPORT_FILE_TYPE("import.file_type"),
    IMPORT_FILE_UNREADABLE("import.file_unreadable"),
    IMPORT_FILE_TOO_LARGE("import.file_too_large"),
    IMPORT_HEADER_MISSING("import.header_missing"),
    IMPORT_TOO_MANY_ROWS("import.too_many_rows"),
    IMPORT_PREVIEW_NOT_FOUND("import.preview_not_found"),
    IMPORT_PREVIEW_EXPIRED("import.preview_expired"),
    IMPORT_PREVIEW_IN_PROGRESS("import.preview_in_progress"),
    IMPORT_RATE_LIMIT("import.rate_limit"),
    LISTING_BULK_TOO_MANY("listing.bulk_too_many"),
    LISTING_BULK_NOT_APPLICABLE("listing.bulk_not_applicable"),
    REPLY_TEMPLATE_LIMIT_REACHED("reply_template.limit_reached"),
    REPLY_TEMPLATE_NOT_FOUND("reply_template.not_found"),
    DEALER_PERMISSION_DENIED("dealer.permission_denied"),
    /** The salon's owner account is blocked by an admin — its team cannot act for it either. */
    DEALER_DISABLED("dealer.disabled"),
    TEAM_LIMIT_REACHED("team.limit_reached"),
    TEAM_ALREADY_MEMBER("team.already_member"),
    TEAM_ALREADY_IN_OTHER_SALON("team.already_in_other_salon"),
    TEAM_INVITATION_NOT_FOUND("team.invitation_not_found"),
    TEAM_INVITATION_RATE_LIMIT("team.invitation_rate_limit"),
    TEAM_MEMBER_NOT_FOUND("team.member_not_found"),
    TEAM_CANNOT_INVITE_SELF("team.cannot_invite_self"),
    NOTIFICATION_PREFERENCE_NOT_CONFIGURABLE("notification.preference_not_configurable"),
    /** “Sifarişlə” only for active verified salons */
    LISTING_ORDER_REQUIRES_SALON("listing.order_requires_salon"),
    LISTING_ORDER_NOT_AUTHORIZED("listing.order_not_authorized"),
    LISTING_ORDER_DISABLED("listing.order_disabled"),
    LISTING_ORDER_MIN_PHOTOS("listing.order_min_photos"),
    LISTING_CUSTOMS_REQUIRED("listing.customs_required"),
    LISTING_NEW_CONDITION_CONFLICT("listing.new_condition_conflict"),
    /** Too many listing creates in the hourly/daily window */
    LISTING_CREATE_RATE_LIMIT("listing.create_rate_limit"),
    CONTACT_REVEAL_RATE_LIMIT("car.contact_reveal_rate_limit"),
    /** Too many public customs-calculator requests from one IP */
    CUSTOMS_CALCULATOR_RATE_LIMIT("customs.calculator_rate_limit"),
    /** Customs estimates are switched off (app.customs.enabled=false) */
    CUSTOMS_CALCULATOR_DISABLED("customs.calculator_disabled"),
    /** Government calculator unreachable, rate-limited, or rejected the inputs */
    CUSTOMS_CALCULATOR_UNAVAILABLE("customs.calculator_unavailable"),
    /** Too many listings still pending moderation */
    LISTING_PENDING_LIMIT("listing.pending_limit"),
    /** Same seller already has a near-duplicate listing (make/model/year/mileage or VIN) */
    LISTING_DUPLICATE("listing.duplicate"),
    /** Bump cooldown (24h since creation or last bump) hasn't elapsed yet */
    LISTING_BUMP_NOT_ELIGIBLE("listing.bump_not_eligible"),
    MEDIA_UNSUPPORTED_TYPE("media.unsupported_type"),
    /** The file's declared/sniffed type is fine, but decoding it (reading pixel dimensions)
     * threw — corrupt bytes, truncated upload, or a codec our decoder doesn't support. */
    MEDIA_DECODE_FAILED("media.decode_failed"),
    /** We couldn't even read the bytes back from where they're stored (S3 permission/network
     * error, local disk read failure) — nothing about the file itself is known to be wrong. */
    MEDIA_STORAGE_READ_FAILED("media.storage_read_failed"),
    /** Decoded fine, but the quality/duration heuristic probe itself threw unexpectedly. */
    MEDIA_PROBE_FAILED("media.probe_failed"),
    MEDIA_VIDEO_TOO_LARGE("media.video_too_large"),
    MEDIA_IMAGE_TOO_LARGE("media.image_too_large"),
    MEDIA_COVER_DIMENSIONS("media.cover_dimensions"),
    MEDIA_COVER_RATIO("media.cover_ratio"),
    MEDIA_IMAGE_DIMENSIONS("media.image_dimensions"),
    MEDIA_IMAGE_BLURRY("media.image_blurry"),
    MEDIA_IMAGE_FRAMED("media.image_framed"),
    MEDIA_IMAGE_SCREENSHOT("media.image_screenshot"),
    MEDIA_VIDEO_DURATION("media.video_duration"),
    /** Source video is longer than MAX_VIDEO_SECONDS but within the trim-eligible ceiling, and
     * no trimStart/trimEnd was sent — client must show the trim UI and resubmit with a range. */
    MEDIA_VIDEO_TRIM_REQUIRED("media.video_trim_required"),
    /** trimStart/trimEnd were sent but don't satisfy the duration/range rules. */
    MEDIA_VIDEO_TRIM_INVALID("media.video_trim_invalid"),
    /** A valid trim range was accepted but ffmpeg itself failed (or compression is disabled) —
     * unlike a plain re-encode, trimming changes visible content, so there is no safe
     * "keep the untrimmed original" fallback here; the upload must be retried. */
    MEDIA_VIDEO_TRIM_FAILED("media.video_trim_failed"),
    MEDIA_DOCUMENT_TOO_LARGE("media.document_too_large"),
    MEDIA_NOT_AUTHORIZED("media.not_authorized"),
    MEDIA_PATH_FORBIDDEN("media.path_forbidden"),
    MEDIA_PATH_INVALID("media.path_invalid"),
    MEDIA_URL_INVALID("media.url_invalid"),
    MEDIA_URL_FETCH_FAILED("media.url_fetch_failed"),
    MEDIA_URL_FORBIDDEN_HOST("media.url_forbidden_host"),
    /** Too many /media/presign calls in the hourly window — caps storage-abuse burst rate. */
    MEDIA_PRESIGN_RATE_LIMIT("media.presign_rate_limit"),
    /** An anonymous (not-yet-signed-in) presign/confirm call arrived with no draftId, or one
     * that doesn't look like a UUID — /media/draft must be called first. */
    MEDIA_DRAFT_REQUIRED("media.draft_required"),
    /** Too many /media/draft calls from this IP in the window — caps anonymous-draft minting. */
    MEDIA_DRAFT_RATE_LIMIT("media.draft_rate_limit"),

    // Admin / roles
    ADMIN_MANAGE_VIA_ADMIN_USERS("admin.manage_via_admin_users"),
    ADMIN_CANNOT_ASSIGN_ADMIN_ROLE("admin.cannot_assign_admin_role"),
    ADMIN_ALREADY_EXISTS("admin.already_exists"),
    SUPER_ADMIN_ROLE_NOT_SEEDED("admin.super_admin_not_seeded"),
    ROLE_NAME_EXISTS("role.name_exists"),
    ROLE_CANNOT_RENAME_SUPER("role.cannot_rename_super"),
    ROLE_CANNOT_MODIFY_SUPER("role.cannot_modify_super"),
    ROLE_CANNOT_DELETE_SUPER("role.cannot_delete_super"),
    ROLE_CANNOT_DELETE_ASSIGNED("role.cannot_delete_assigned"),
    ROLE_REASSIGN_SAME("role.reassign_same"),
    ROLE_REASSIGN_NOT_FOUND("role.reassign_not_found"),
    ROLE_CANNOT_ASSIGN_SUPER("role.cannot_assign_super"),
    ROLE_CANNOT_REASSIGN_SUPER("role.cannot_reassign_super"),
    STAFF_CANNOT_CHANGE_SUPER("staff.cannot_change_super"),
    STAFF_CANNOT_DISABLE_SUPER("staff.cannot_disable_super"),
    STAFF_CANNOT_DELETE_SUPER("staff.cannot_delete_super"),
    PERMISSION_UNKNOWN("permission.unknown"),

    // Business state
    VERIFICATION_NOT_PENDING("verification.not_pending"),
    BUSINESS_APPLICATION_NOT_PENDING("business_application.not_pending"),
    BUSINESS_APPLICATION_NOT_FOUND("business_application.not_found"),
    /** "Rəsmi diler" ticked without naming a make — Rəsmi is granted per make. */
    BUSINESS_APPLICATION_MAKES_REQUIRED("business_application.makes_required"),
    /** Another account already signs in with this phone number. */
    AUTH_PHONE_IN_USE("auth.phone_in_use"),
    DEALER_ALREADY_VERIFIED("dealer.already_verified"),
    /** Business type is exclusive — an existing dealer can't add/switch to the other type
     * in place; they must delete their account and reapply fresh. */
    DEALER_ALREADY_HAS_BUSINESS_TYPE("dealer.already_has_business_type"),
    /** Another live dealer or a pending application already uses this company name. */
    DEALER_COMPANY_NAME_TAKEN("dealer.company_name_taken"),
    DEALER_VERIFICATION_PENDING("dealer.verification_pending"),
    SALON_NOT_READY("salon.not_ready"),
    SALON_NOT_ACTIVE("salon.not_active"),
    SALON_ALREADY_ACTIVE("salon.already_active"),
    SALON_PENDING_REVIEW("salon.pending_review"),
    SALON_PROFILE_PENDING("salon.profile_pending"),
    SALON_NO_PENDING("salon.no_pending"),
    SALON_ADDRESS_REQUIRED("salon.address_required"),
    SALON_CITY_REQUIRED("salon.city_required"),
    SALON_PHONE_REQUIRED("salon.phone_required"),
    SALON_WHATSAPP_REQUIRED("salon.whatsapp_required"),
    SALON_HOURS_REQUIRED("salon.hours_required"),
    SALON_COMPANY_REQUIRED("salon.company_required"),
    SALON_LOGO_REQUIRED("salon.logo_required"),
    SALON_COVER_REQUIRED("salon.cover_required"),
    SALON_DESCRIPTION_REQUIRED("salon.description_required"),
    DATA_INTEGRITY("data.integrity_violation"),

    // Services
    SMS_UNAVAILABLE("service.sms_unavailable"),
    EMAIL_UNAVAILABLE("service.email_unavailable"),
    SERVICE_BACKEND_UNAVAILABLE("service.backend_unavailable"),

    INTERNAL_ERROR("error.internal");

    private final String code;
}
