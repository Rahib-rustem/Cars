package com.cars.account.dto;

import com.cars.dealer.DealerBusinessType;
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
    /** Always false when email is null — see AccountService#getSummary. */
    private boolean emailVerified;
    private String firstName;
    private String lastName;
    private Role role;
    private long activeListings;
    private long pendingListings;
    private long totalListings;
    /** False while any in-progress platform activity must be finished first (listings, reviews, etc.). */
    private boolean canDeleteAccount;

    // Populated only when role == DEALER and a Dealer record exists — the mobile app has no
    // other way to know it: business status was previously invisible on mobile entirely,
    // showing the "apply to become a business" prompt even to an already-approved dealer.
    private Long dealerId;
    private String companyName;
    private DealerBusinessType businessType;
    private boolean dealerVerified;
}
