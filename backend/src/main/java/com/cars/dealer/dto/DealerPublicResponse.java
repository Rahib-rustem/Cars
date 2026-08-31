package com.cars.dealer.dto;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerTier;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DealerPublicResponse {
    private Long id;
    private String companyName;
    /** SHOWROOM vs IMPORTER — frontend needs this so an importer's minimal profile page never
     * labels itself "Avtosalon" (breadcrumb, etc.); see docs/DEALERS.md §1. */
    private DealerBusinessType businessType;
    private String description;
    /** Optional one-line activity subtitle. Empty means hidden. */
    private String tagline;
    private String logoUrl;
    private String coverPhotoUrl;
    /** Ordered cover photos for header carousel (detail + list may include). */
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
    /** True when this dealer has at least one ACTIVE official-representative make grant.
     *  Set on detail endpoints only (list stays false to avoid N+1). */
    private boolean officialRepresentative;
    private DealerTier tier;
    private boolean offersFinancing;
    private boolean offersTradeIn;
    private boolean offersWarranty;
    private boolean offersTestDrive;
    private LocalDateTime createdAt;
    private long activeListingCount;
    /** Included on detail endpoints only */
    private String contactEmail;
    /** Showroom / verification photos — detail only */
    private List<String> documents;
}
