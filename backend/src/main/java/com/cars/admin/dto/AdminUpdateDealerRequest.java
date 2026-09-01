package com.cars.admin.dto;

import com.cars.common.ValidationMessages;
import com.cars.dealer.DealerBusinessType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class AdminUpdateDealerRequest {

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String firstName;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String lastName;

    @Email(message = ValidationMessages.EMAIL)
    private String email;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String phone;

    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String password;

    private Boolean enabled;
    private DealerBusinessType businessType;
    private Boolean officialRepresentative;

    @Size(max = 200, message = ValidationMessages.SIZE_MAX)
    private String companyName;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String city;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String website;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String address;

    private List<@Size(max = 500, message = ValidationMessages.SIZE_MAX) String> addresses;

    @Size(max = 4000, message = ValidationMessages.SIZE_MAX)
    private String description;

    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String logoUrl;

    @Size(max = 1000, message = ValidationMessages.SIZE_MAX)
    private String coverPhotoUrl;

    private List<@Size(max = 1000, message = ValidationMessages.SIZE_MAX) String> coverPhotoUrls;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String salonPhone;

    @Email(message = ValidationMessages.EMAIL)
    private String salonEmail;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String whatsapp;

    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String workingHours;

    private Boolean offersFinancing;
    private Boolean offersTradeIn;
    private Boolean offersWarranty;
    private Boolean offersTestDrive;

    @Size(max = 50, message = ValidationMessages.SIZE_MAX)
    private String taxId;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String businessRegNo;
}
