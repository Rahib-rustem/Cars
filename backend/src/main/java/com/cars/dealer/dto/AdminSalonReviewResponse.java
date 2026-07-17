package com.cars.dealer.dto;

import com.cars.dealer.Dealer;
import com.cars.dealer.ProfileChangeStatus;
import com.cars.dealer.SalonProfileData;
import com.cars.dealer.SalonStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSalonReviewResponse {

    public enum ReviewKind {
        FIRST_SUBMIT,
        PROFILE_CHANGE
    }

    private Long dealerId;
    private String companyName;
    private String email;
    private String phone;
    private ReviewKind kind;
    private SalonStatus salonStatus;
    private ProfileChangeStatus profileChangeStatus;
    private SalonProfileData published;
    private SalonProfileData pending;
    private LocalDateTime updatedAt;

    public static AdminSalonReviewResponse from(Dealer dealer) {
        ReviewKind kind = dealer.getSalonStatus() == SalonStatus.PENDING_REVIEW
                ? ReviewKind.FIRST_SUBMIT
                : ReviewKind.PROFILE_CHANGE;

        return AdminSalonReviewResponse.builder()
                .dealerId(dealer.getId())
                .companyName(dealer.getCompanyName())
                .email(dealer.getUser() != null ? dealer.getUser().getEmail() : null)
                .phone(dealer.getPhone() != null
                        ? dealer.getPhone()
                        : (dealer.getUser() != null ? dealer.getUser().getPhone() : null))
                .kind(kind)
                .salonStatus(dealer.getSalonStatus())
                .profileChangeStatus(dealer.getProfileChangeStatus())
                .published(DealerSalonResponse.publishedFrom(dealer))
                .pending(normalizeProfileCovers(dealer.getPendingProfile()))
                .updatedAt(dealer.getUpdatedAt())
                .build();
    }

    private static SalonProfileData normalizeProfileCovers(SalonProfileData profile) {
        if (profile == null) {
            return null;
        }
        var covers = DealerSalonResponse.resolveCoverUrls(profile.getCoverPhotoUrls(), profile.getCoverPhotoUrl());
        profile.setCoverPhotoUrls(covers);
        profile.setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
        return profile;
    }
}
