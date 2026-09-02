package com.cars.mobile;

import com.cars.dealer.dto.DealerPublicResponse;

/**
 * The subset of {@link DealerPublicResponse} a directory grid item actually shows — mirrors
 * {@link MobileDealerProfileResponse}'s field-naming convention but drops detail-only fields
 * (description, coverPhotoUrl, country, phone, whatsapp, workingHours) that only matter once a
 * buyer has already tapped through to a specific dealer's own page.
 */
public record MobileDealerSummaryResponse(
        Long id,
        String companyName,
        String tagline,
        String businessType,
        String logoUrl,
        String address,
        String city,
        String slug,
        boolean verified,
        boolean officialRepresentative,
        long activeListingCount
) {
    public static MobileDealerSummaryResponse from(DealerPublicResponse source) {
        return new MobileDealerSummaryResponse(
                source.getId(),
                source.getCompanyName(),
                source.getTagline(),
                source.getBusinessType() == null ? null : source.getBusinessType().name(),
                source.getLogoUrl(),
                source.getAddress(),
                source.getCity(),
                source.getSlug(),
                source.isVerified(),
                source.isOfficialRepresentative(),
                source.getActiveListingCount()
        );
    }
}
