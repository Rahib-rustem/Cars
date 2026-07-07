package com.cars.inquiry;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class InquiryRequest {

    @NotBlank
    @Size(max = 2000)
    private String message;

    @NotBlank
    private String contactName;

    @Email
    @NotBlank
    private String contactEmail;

    private String contactPhone;
}
