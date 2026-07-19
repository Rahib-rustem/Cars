package com.cars.ai.dto;

import com.cars.user.ListingTrust;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateListingTrustRequest {
    @NotNull
    private ListingTrust listingTrust;
}
