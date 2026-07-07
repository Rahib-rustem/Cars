package com.cars.dealer;

import lombok.Data;

@Data
public class DealerProfileUpdateRequest {
    private String description;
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
}
