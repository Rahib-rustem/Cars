package com.cars.mobile;

import com.cars.dealer.DealerBusinessType;

import java.util.List;

public record MobileListingPolicyResponse(
        SellerType sellerType,
        boolean listingCreationAllowed,
        boolean orderListingsEnabled,
        boolean orderListingRequired,
        int regularMinimumImages,
        int orderMinimumImages,
        List<String> eligibleOrderMakes
) {
    public enum SellerType {
        PERSONAL,
        SHOWROOM
    }

    static SellerType sellerType(DealerBusinessType businessType) {
        return businessType == null ? SellerType.PERSONAL : SellerType.SHOWROOM;
    }
}
