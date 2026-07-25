package com.cars.dealer.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DealerProfileUpdateRequest {

    @Size(max = 4000, message = ValidationMessages.SIZE_MAX)
    private String description;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String website;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String address;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String city;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String phone;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String whatsapp;

    @Size(max = 200, message = ValidationMessages.SIZE_MAX)
    private String workingHours;

    private Boolean offersFinancing;
    private Boolean offersTradeIn;
    private Boolean offersWarranty;
    private Boolean offersTestDrive;
}
