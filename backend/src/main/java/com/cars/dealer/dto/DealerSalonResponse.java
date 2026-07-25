package com.cars.dealer.dto;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerTier;
import com.cars.dealer.ProfileChangeStatus;
import com.cars.dealer.SalonProfileData;
import com.cars.dealer.SalonStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DealerSalonResponse {

    private Long dealerId;
    private SalonStatus salonStatus;
    private ProfileChangeStatus profileChangeStatus;
    private String profileRejectReason;
    private boolean verified;
    private DealerTier tier;
    private com.cars.dealer.DealerBusinessType businessType;
    private String slug;
    private SalonProfileData published;
    private SalonProfileData pending;
    private boolean canActivate;
    private boolean canDeactivate;
    private boolean canSubmit;
    private boolean canEdit;

    public static DealerSalonResponse from(Dealer dealer) {
        SalonStatus status = dealer.getSalonStatus() != null ? dealer.getSalonStatus() : SalonStatus.NONE;
        ProfileChangeStatus changeStatus = dealer.getProfileChangeStatus() != null
                ? dealer.getProfileChangeStatus()
                : ProfileChangeStatus.NONE;

        boolean pendingReview = status == SalonStatus.PENDING_REVIEW
                || changeStatus == ProfileChangeStatus.PENDING;
        SalonProfileData published = publishedFrom(dealer);
        boolean profileComplete = isProfileComplete(published);

        return DealerSalonResponse.builder()
                .dealerId(dealer.getId())
                .salonStatus(status)
                .profileChangeStatus(changeStatus)
                .profileRejectReason(dealer.getProfileRejectReason())
                .verified(dealer.isVerified())
                .tier(dealer.getTier())
                .businessType(dealer.getBusinessType() != null
                        ? dealer.getBusinessType()
                        : com.cars.dealer.DealerBusinessType.SHOWROOM)
                .slug(dealer.getSlug())
                .published(published)
                .pending(normalizePendingCovers(dealer.getPendingProfile()))
                .canActivate(status == SalonStatus.READY && profileComplete && changeStatus != ProfileChangeStatus.PENDING)
                .canDeactivate(status == SalonStatus.ACTIVE)
                .canSubmit(!pendingReview && (status == SalonStatus.NONE
                        || status == SalonStatus.DRAFT
                        || status == SalonStatus.READY
                        || status == SalonStatus.ACTIVE
                        || changeStatus == ProfileChangeStatus.REJECTED))
                .canEdit(!pendingReview)
                .build();
    }

    private static SalonProfileData normalizePendingCovers(SalonProfileData pending) {
        if (pending == null) {
            return null;
        }
        List<String> covers = resolveCoverUrls(pending.getCoverPhotoUrls(), pending.getCoverPhotoUrl());
        pending.setCoverPhotoUrls(covers);
        pending.setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
        return pending;
    }

    public static SalonProfileData publishedFrom(Dealer dealer) {
        List<String> covers = resolveCoverUrls(dealer.getCoverPhotoUrls(), dealer.getCoverPhotoUrl());
        return SalonProfileData.builder()
                .companyName(dealer.getCompanyName())
                .description(dealer.getDescription())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(covers.isEmpty() ? null : covers.get(0))
                .coverPhotoUrls(covers)
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .city(dealer.getCity())
                .phone(dealer.getPhone())
                .whatsapp(dealer.getWhatsapp())
                .workingHours(dealer.getWorkingHours())
                .offersFinancing(Boolean.TRUE.equals(dealer.getOffersFinancing()))
                .offersTradeIn(Boolean.TRUE.equals(dealer.getOffersTradeIn()))
                .offersWarranty(Boolean.TRUE.equals(dealer.getOffersWarranty()))
                .offersTestDrive(Boolean.TRUE.equals(dealer.getOffersTestDrive()))
                .build();
    }

    public static boolean isProfileComplete(SalonProfileData profile) {
        if (profile == null) return false;
        return hasText(profile.getCompanyName())
                && hasText(profile.getAddress())
                && hasText(profile.getCity())
                && hasText(profile.getPhone())
                && hasText(profile.getWhatsapp())
                && hasText(profile.getWorkingHours())
                && hasText(profile.getDescription())
                && hasText(profile.getLogoUrl())
                && hasCover(profile);
    }

    public static List<String> resolveCoverUrls(List<String> urls, String primary) {
        List<String> out = new ArrayList<>();
        if (urls != null) {
            for (String url : urls) {
                if (url != null && !url.isBlank() && !out.contains(url.trim())) {
                    out.add(url.trim());
                }
            }
        }
        if (out.isEmpty() && primary != null && !primary.isBlank()) {
            out.add(primary.trim());
        }
        return out;
    }

    public static boolean hasCover(SalonProfileData profile) {
        if (profile.getCoverPhotoUrls() != null) {
            for (String url : profile.getCoverPhotoUrls()) {
                if (url != null && !url.isBlank()) return true;
            }
        }
        return hasText(profile.getCoverPhotoUrl());
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
