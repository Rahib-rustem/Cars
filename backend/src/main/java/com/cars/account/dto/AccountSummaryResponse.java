package com.cars.account.dto;

import com.cars.user.Role;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AccountSummaryResponse {
    private Long userId;
    private String phone;
    /** Null when user has no real email (e.g. OTP placeholder). */
    private String email;
    private String firstName;
    private String lastName;
    private Role role;
    private long activeListings;
    private long pendingListings;
    private long totalListings;
    /** False while any in-progress platform activity must be finished first (listings, reviews, etc.). */
    private boolean canDeleteAccount;
}
