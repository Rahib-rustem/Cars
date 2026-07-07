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
    private Long userId;
    private String firstName;
    private String lastName;
    private String companyName;
    private String email;
    private String phone;
    private String city;
    private String website;
    private String address;
    private boolean enabled;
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
                .userId(dealer.getUser().getId())
                .firstName(dealer.getUser().getFirstName())
                .lastName(dealer.getUser().getLastName())
                .companyName(dealer.getCompanyName())
                .email(dealer.getUser().getEmail())
                .phone(dealer.getPhone() != null ? dealer.getPhone() : dealer.getUser().getPhone())
                .city(dealer.getCity())
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .enabled(dealer.getUser().isEnabled())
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
