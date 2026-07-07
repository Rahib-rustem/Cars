package com.cars.account;

import com.cars.user.Role;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AccountSummaryResponse {
    private Long userId;
    private String phone;
    private String email;
    private String firstName;
    private String lastName;
    private Role role;
    private long activeListings;
    private long pendingListings;
    private long totalListings;
}
