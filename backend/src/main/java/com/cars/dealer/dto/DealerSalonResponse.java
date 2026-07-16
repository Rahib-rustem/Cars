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

        return DealerSalonResponse.builder()
                .dealerId(dealer.getId())
                .salonStatus(status)
                .profileChangeStatus(changeStatus)
                .profileRejectReason(dealer.getProfileRejectReason())
                .verified(dealer.isVerified())
                .tier(dealer.getTier())
                .slug(dealer.getSlug())
                .published(publishedFrom(dealer))
                .pending(dealer.getPendingProfile())
                .canActivate(status == SalonStatus.READY)
                .canDeactivate(status == SalonStatus.ACTIVE)
                .canSubmit(!pendingReview && (status == SalonStatus.NONE
                        || status == SalonStatus.DRAFT
                        || status == SalonStatus.READY
                        || status == SalonStatus.ACTIVE
                        || changeStatus == ProfileChangeStatus.REJECTED))
                .canEdit(!pendingReview)
                .build();
    }

    public static SalonProfileData publishedFrom(Dealer dealer) {
        return SalonProfileData.builder()
                .companyName(dealer.getCompanyName())
                .description(dealer.getDescription())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(dealer.getCoverPhotoUrl())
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
}
