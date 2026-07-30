package com.cars.common;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class LegacyErrorMapper {

    private static final Pattern ROLE_DELETE_ASSIGNED = Pattern.compile(
            "Cannot delete role because it is assigned to (\\d+) admin user\\(s\\)(?:: (.+))?"
    );

    private LegacyErrorMapper() {}

    static ErrorCode fromMessage(String message) {
        if (message == null || message.isBlank()) {
            return null;
        }
        return switch (message) {
            case "Invalid credentials" -> ErrorCode.AUTH_INVALID_CREDENTIALS;
            case "Account is disabled" -> ErrorCode.AUTH_ACCOUNT_DISABLED;
            case "Email already in use" -> ErrorCode.AUTH_EMAIL_IN_USE;
            case "Reset token has expired" -> ErrorCode.AUTH_RESET_TOKEN_EXPIRED;
            case "Invalid or expired reset token" -> ErrorCode.AUTH_RESET_TOKEN_INVALID;
            case "Current password is incorrect" -> ErrorCode.AUTH_CURRENT_PASSWORD_INCORRECT;
            case "User not found" -> ErrorCode.AUTH_USER_NOT_FOUND;
            case "OTP expired or not found" -> ErrorCode.AUTH_OTP_EXPIRED;
            case "OTP attempt limit exceeded. Please request a new code." -> ErrorCode.AUTH_OTP_LIMIT_EXCEEDED;
            case "Invalid OTP code" -> ErrorCode.AUTH_OTP_INVALID;
            case "Too many OTP requests. Please wait before trying again." -> ErrorCode.AUTH_OTP_RATE_LIMIT;
            case "Admin accounts must be created via /api/auth/admin/register" -> ErrorCode.AUTH_ADMIN_REGISTER_FORBIDDEN;
            case "Admin registration is only allowed for the first admin" -> ErrorCode.AUTH_ADMIN_BOOTSTRAP_CLOSED;
            case "You don't own this listing" -> ErrorCode.LISTING_NOT_OWNED;
            case "Not authorized" -> ErrorCode.MEDIA_NOT_AUTHORIZED;
            case "dealerId is required" -> ErrorCode.DEALER_ID_REQUIRED;
            case "Company name is required for dealers" -> ErrorCode.COMPANY_NAME_REQUIRED;
            case "Admin accounts are managed under Admin Users" -> ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS;
            case "Cannot assign admin role here" -> ErrorCode.ADMIN_CANNOT_ASSIGN_ADMIN_ROLE;
            case "Role name already exists" -> ErrorCode.ROLE_NAME_EXISTS;
            case "Role not found" -> ErrorCode.ROLE_NOT_FOUND;
            case "Admin user not found" -> ErrorCode.ADMIN_USER_NOT_FOUND;
            case "Cannot assign Super Admin role" -> ErrorCode.ROLE_CANNOT_ASSIGN_SUPER;
            case "Cannot delete Super Admin" -> ErrorCode.STAFF_CANNOT_DELETE_SUPER;
            case "Cannot delete Super Admin role" -> ErrorCode.ROLE_CANNOT_DELETE_SUPER;
            case "Cannot rename Super Admin role" -> ErrorCode.ROLE_CANNOT_RENAME_SUPER;
            case "Cannot modify Super Admin role permissions" -> ErrorCode.ROLE_CANNOT_MODIFY_SUPER;
            case "Cannot change Super Admin role" -> ErrorCode.STAFF_CANNOT_CHANGE_SUPER;
            case "Cannot disable Super Admin" -> ErrorCode.STAFF_CANNOT_DISABLE_SUPER;
            case "Reassign role must differ from role being deleted" -> ErrorCode.ROLE_REASSIGN_SAME;
            case "Reassign role not found" -> ErrorCode.ROLE_REASSIGN_NOT_FOUND;
            case "Cannot reassign Super Admin to another role via delete" -> ErrorCode.ROLE_CANNOT_REASSIGN_SUPER;
            case "Request is not pending" -> ErrorCode.VERIFICATION_NOT_PENDING;
            case "Dealer is already verified" -> ErrorCode.DEALER_ALREADY_VERIFIED;
            case "A verification request is already pending" -> ErrorCode.DEALER_VERIFICATION_PENDING;
            case "Admin already exists" -> ErrorCode.ADMIN_ALREADY_EXISTS;
            case "Super Admin role not seeded" -> ErrorCode.SUPER_ADMIN_ROLE_NOT_SEEDED;
            case "SMS göndərilmədi. Bir az sonra cəhd edin." -> ErrorCode.SMS_UNAVAILABLE;
            case "E-poçt göndərilmədi. Bir az sonra cəhd edin." -> ErrorCode.EMAIL_UNAVAILABLE;
            default -> matchPrefix(message);
        };
    }

    private static ErrorCode matchPrefix(String message) {
        if (message.startsWith("Car not found")) return ErrorCode.CAR_NOT_FOUND;
        if (message.startsWith("Dealer not found")) return ErrorCode.DEALER_NOT_FOUND;
        if (message.startsWith("User not found")) return ErrorCode.USER_NOT_FOUND;
        if (message.startsWith("Inquiry not found")) return ErrorCode.INQUIRY_NOT_FOUND;
        if (message.startsWith("Media not found")) return ErrorCode.MEDIA_NOT_FOUND;
        if (message.startsWith("Role not found")) return ErrorCode.ROLE_NOT_FOUND;
        if (message.startsWith("Verification request not found")) return ErrorCode.VERIFICATION_NOT_FOUND;
        if (message.startsWith("Unsupported video type")) return ErrorCode.MEDIA_UNSUPPORTED_TYPE;
        if (message.startsWith("Video exceeds maximum size")) return ErrorCode.MEDIA_VIDEO_TOO_LARGE;
        if (message.startsWith("Unsupported content type")) return ErrorCode.MEDIA_UNSUPPORTED_TYPE;
        if (message.startsWith("Image exceeds maximum size")) return ErrorCode.MEDIA_IMAGE_TOO_LARGE;
        if (message.startsWith("Unknown permission")) return ErrorCode.PERMISSION_UNKNOWN;
        if (ROLE_DELETE_ASSIGNED.matcher(message).matches()) return ErrorCode.ROLE_CANNOT_DELETE_ASSIGNED;
        if (message.startsWith("Cannot delete role because it is assigned to")) {
            return ErrorCode.ROLE_CANNOT_DELETE_ASSIGNED;
        }
        return null;
    }

    static Map<String, Object> paramsForMessage(String message) {
        Map<String, Object> params = new HashMap<>();
        if (message == null) {
            return params;
        }
        Matcher matcher = ROLE_DELETE_ASSIGNED.matcher(message);
        if (matcher.matches()) {
            params.put("count", matcher.group(1));
            if (matcher.group(2) != null && !matcher.group(2).isBlank()) {
                params.put("users", matcher.group(2));
            }
        }
        return params;
    }
}
