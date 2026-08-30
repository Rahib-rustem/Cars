package com.cars.mobile;

import com.cars.dealer.dto.DealerPublicResponse;

public record MobileDealerProfileResponse(
        Long id,
        String companyName,
        String businessType,
        String description,
        String tagline,
        String logoUrl,
        String coverPhotoUrl,
        String address,
        String city,
        String country,
        String phone,
        String whatsapp,
        String workingHours,
        String slug,
        boolean verified,
        boolean officialRepresentative,
        long activeListingCount
) {
    public static MobileDealerProfileResponse from(DealerPublicResponse source) {
        return new MobileDealerProfileResponse(
                source.getId(),
                source.getCompanyName(),
                source.getBusinessType() == null ? null : source.getBusinessType().name(),
                source.getDescription(),
                source.getTagline(),
                source.getLogoUrl(),
                source.getCoverPhotoUrl(),
                source.getAddress(),
                source.getCity(),
                source.getCountry(),
                source.getPhone(),
                source.getWhatsapp(),
                source.getWorkingHours(),
                source.getSlug(),
                source.isVerified(),
                source.isOfficialRepresentative(),
                source.getActiveListingCount()
        );
    }
}
