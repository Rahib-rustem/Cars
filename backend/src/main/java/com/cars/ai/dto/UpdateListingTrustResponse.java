package com.cars.ai.dto;

import com.cars.user.ListingTrust;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UpdateListingTrustResponse {
    private Long userId;
    private ListingTrust listingTrust;
}
