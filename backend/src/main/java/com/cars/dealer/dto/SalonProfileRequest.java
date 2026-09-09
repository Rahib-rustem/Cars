package com.cars.dealer.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class SalonProfileRequest {

    @Size(max = 200, message = ValidationMessages.SIZE_MAX)
    private String companyName;

    @Size(max = 4000, message = ValidationMessages.SIZE_MAX)
    private String description;

    @Size(max = 80, message = ValidationMessages.SIZE_MAX)
    private String tagline;

    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String logoUrl;

    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String coverPhotoUrl;

    @Size(max = 5, message = ValidationMessages.SIZE_MAX)
    private List<@Size(max = 1000, message = ValidationMessages.SIZE_MAX) String> coverPhotoUrls;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String website;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String address;

    private List<@Size(max = 500, message = ValidationMessages.SIZE_MAX) String> addresses;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String city;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String phone;

    @Email(message = ValidationMessages.EMAIL)
    @Size(max = 255, message = ValidationMessages.SIZE_MAX)
    private String email;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String whatsapp;

    @Size(max = 200, message = ValidationMessages.SIZE_MAX)
    private String workingHours;

    private Boolean offersFinancing;
    private Boolean offersTradeIn;
    private Boolean offersWarranty;
    private Boolean offersTestDrive;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String businessRegNo;

    @Size(max = 50, message = ValidationMessages.SIZE_MAX)
    private String taxId;

    private List<String> documents;
}
