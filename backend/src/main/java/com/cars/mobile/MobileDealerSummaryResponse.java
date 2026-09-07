package com.cars.mobile;

import com.cars.dealer.dto.DealerPublicResponse;

/**
 * The subset of {@link DealerPublicResponse} a directory grid item actually shows — mirrors
 * {@link MobileDealerProfileResponse}'s field-naming convention. Drops detail-only fields
 * (country, phone, whatsapp, workingHours) that only matter once a buyer has already tapped
 * through to a specific dealer's own page, but does carry {@code description} and
 * {@code coverPhotoUrl} — the grid card shows both (2026-09-05, mobil card redizaynı).
 */
public record MobileDealerSummaryResponse(
        Long id,
        String companyName,
        String tagline,
        String description,
        String businessType,
        String logoUrl,
        String coverPhotoUrl,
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
                source.getDescription(),
                source.getBusinessType() == null ? null : source.getBusinessType().name(),
                source.getLogoUrl(),
                source.getCoverPhotoUrl(),
                source.getAddress(),
                source.getCity(),
                source.getSlug(),
                source.isVerified(),
                source.isOfficialRepresentative(),
                source.getActiveListingCount()
        );
    }
}
