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
                // Same gate as DealerSalonService.activate(): a name and a reachable phone (the
                // login phone stands in). Before 2026-11-14 this asked for a logo and a cover, so
                // a salon approved without them — which activate() accepts — never got the button.
                .canActivate(status == SalonStatus.READY && isPublishable(published)
                        && changeStatus != ProfileChangeStatus.PENDING)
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

    public static List<String> resolveAddresses(Dealer dealer) {
        List<String> addresses = dealer.getAddresses();
        if (addresses != null && !addresses.isEmpty()) {
            return addresses;
        }
        String single = dealer.getAddress();
        return (single != null && !single.isBlank()) ? List.of(single) : List.of();
    }

    public static SalonProfileData publishedFrom(Dealer dealer) {
        List<String> covers = resolveCoverUrls(dealer.getCoverPhotoUrls(), dealer.getCoverPhotoUrl());
        List<String> addresses = resolveAddresses(dealer);
        return SalonProfileData.builder()
                .companyName(dealer.getCompanyName())
                .description(dealer.getDescription())
                .tagline(dealer.getTagline())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(covers.isEmpty() ? null : covers.get(0))
                .coverPhotoUrls(covers)
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .addresses(addresses)
                .city(dealer.getCity())
                // Optional extra salon number; a customer-facing profile always shows *some*
                // phone, so fall back to the dealer's own account (login) number.
                .phone(hasText(dealer.getPhone())
                        ? dealer.getPhone()
                        : (dealer.getUser() != null ? dealer.getUser().getPhone() : null))
                // Unlike phone, deliberately NO fallback to the account's login email — that's
                // the dealer's personal inbox and must never leak to a public profile.
                .email(dealer.getEmail())
                .whatsapp(dealer.getWhatsapp())
                .workingHours(dealer.getWorkingHours())
                .offersFinancing(Boolean.TRUE.equals(dealer.getOffersFinancing()))
                .offersTradeIn(Boolean.TRUE.equals(dealer.getOffersTradeIn()))
                .offersWarranty(Boolean.TRUE.equals(dealer.getOffersWarranty()))
                .offersTestDrive(Boolean.TRUE.equals(dealer.getOffersTestDrive()))
                .build();
    }

    /** Publishable = DealerSalonService#requirePublishable: a company name and a phone. */
    public static boolean isPublishable(SalonProfileData profile) {
        return profile != null && hasText(profile.getCompanyName()) && hasText(profile.getPhone());
    }

    public static boolean isProfileComplete(SalonProfileData profile) {
        if (profile == null) return false;
        // Company name, logo and at least one cover are required so the public
        // card is never a blank placeholder. Address, hours and description stay optional.
        return hasText(profile.getCompanyName())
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

    /** Branch locations — same de-dupe/fallback shape as {@link #resolveCoverUrls}. */
    public static List<String> resolveAddressList(List<String> addresses, String primary) {
        List<String> out = new ArrayList<>();
        if (addresses != null) {
            for (String address : addresses) {
                if (address != null && !address.isBlank() && !out.contains(address.trim())) {
                    out.add(address.trim());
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
