package com.cars.admin.dto;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDealerResponse {
    private Long id;
    private String companyName;
    private String email;
    private String phone;
    private String city;
    private String website;
    private String logoUrl;
    private String slug;
    private boolean verified;
    private DealerTier tier;
    private Long activeCarsCount;
    private Long totalCarsCount;
    private LocalDateTime verifiedAt;
    private String verifiedByName;
    private LocalDateTime createdAt;

    public static AdminDealerResponse from(Dealer dealer, long activeCars, long totalCars) {
        return AdminDealerResponse.builder()
                .id(dealer.getId())
                .companyName(dealer.getCompanyName())
                .email(dealer.getUser().getEmail())
                .phone(dealer.getPhone())
                .city(dealer.getCity())
                .website(dealer.getWebsite())
                .logoUrl(dealer.getLogoUrl())
                .slug(dealer.getSlug())
                .verified(dealer.isVerified())
                .tier(dealer.getTier())
                .activeCarsCount(activeCars)
                .totalCarsCount(totalCars)
                .verifiedAt(dealer.getVerifiedAt())
                .verifiedByName(dealer.getVerifiedBy() != null
                        ? dealer.getVerifiedBy().getFirstName() + " " + dealer.getVerifiedBy().getLastName()
                        : null)
                .createdAt(dealer.getCreatedAt())
                .build();
    }
}
