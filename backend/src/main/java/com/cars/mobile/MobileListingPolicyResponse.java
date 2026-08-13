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
        SHOWROOM,
        IMPORTER
    }

    static SellerType sellerType(DealerBusinessType businessType) {
        if (businessType == null) {
            return SellerType.PERSONAL;
        }
        return switch (businessType) {
            case SHOWROOM -> SellerType.SHOWROOM;
            case IMPORTER -> SellerType.IMPORTER;
        };
    }
}
