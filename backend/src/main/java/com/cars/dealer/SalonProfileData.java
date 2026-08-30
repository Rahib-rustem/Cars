package com.cars.dealer;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/** Pending or draft salon profile payload stored as JSONB. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalonProfileData {

    private String companyName;
    private String description;
    private String tagline;
    private String logoUrl;
    /** Primary cover — first of coverPhotoUrls when present. */
    private String coverPhotoUrl;
    @Builder.Default
    private List<String> coverPhotoUrls = new ArrayList<>();
    private String website;
    /** Primary/first location — mirrors addresses[0] for list cards & legacy clients. */
    private String address;
    @Builder.Default
    private List<String> addresses = new ArrayList<>();
    private String city;
    private String phone;
    /** Public salon contact email — distinct from the dealer's account login email. */
    private String email;
    private String whatsapp;
    private String workingHours;
    private Boolean offersFinancing;
    private Boolean offersTradeIn;
    private Boolean offersWarranty;
    private Boolean offersTestDrive;
    private String businessRegNo;
    private String taxId;

    @Builder.Default
    private List<String> documents = new ArrayList<>();
}
