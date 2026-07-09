package com.cars.inquiry;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class InquiryRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 2000, message = ValidationMessages.SIZE_MAX)
    private String message;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 200, message = ValidationMessages.SIZE_MAX)
    private String contactName;

    @Email(message = ValidationMessages.EMAIL)
    @NotBlank(message = ValidationMessages.REQUIRED)
    private String contactEmail;

    @Size(max = 30, message = ValidationMessages.SIZE_MAX)
    private String contactPhone;
}
