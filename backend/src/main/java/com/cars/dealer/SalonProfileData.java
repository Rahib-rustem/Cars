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
    private String logoUrl;
    /** Primary cover — first of coverPhotoUrls when present. */
    private String coverPhotoUrl;
    @Builder.Default
    private List<String> coverPhotoUrls = new ArrayList<>();
    private String website;
    private String address;
    private String city;
    private String phone;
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
