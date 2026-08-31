package com.cars.dealer.dto;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/** Safe API shape for /dashboard/profile — never exposes User / verifiedBy proxies. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DealerProfileResponse {
    private Long id;
    private String companyName;
    private String description;
    private String tagline;
    private String logoUrl;
    private String coverPhotoUrl;
    private List<String> coverPhotoUrls;
    private String website;
    private String address;
    private String city;
    private String country;
    private String phone;
    private String whatsapp;
    private String workingHours;
    private String slug;
    private boolean verified;
    private DealerTier tier;
    private boolean offersFinancing;
    private boolean offersTradeIn;
    private boolean offersWarranty;
    private boolean offersTestDrive;
    private LocalDateTime createdAt;

    public static DealerProfileResponse from(Dealer dealer) {
        return DealerProfileResponse.builder()
                .id(dealer.getId())
                .companyName(dealer.getCompanyName())
                .description(dealer.getDescription())
                .tagline(dealer.getTagline())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(dealer.getCoverPhotoUrl())
                .coverPhotoUrls(dealer.getCoverPhotoUrls())
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .city(dealer.getCity())
                .country(dealer.getCountry())
                .phone(dealer.getPhone())
                .whatsapp(dealer.getWhatsapp())
                .workingHours(dealer.getWorkingHours())
                .slug(dealer.getSlug())
                .verified(dealer.isSalonActive())
                .tier(dealer.getTier())
                .offersFinancing(Boolean.TRUE.equals(dealer.getOffersFinancing()))
                .offersTradeIn(Boolean.TRUE.equals(dealer.getOffersTradeIn()))
                .offersWarranty(Boolean.TRUE.equals(dealer.getOffersWarranty()))
                .offersTestDrive(Boolean.TRUE.equals(dealer.getOffersTestDrive()))
                .createdAt(dealer.getCreatedAt())
                .build();
    }
}
