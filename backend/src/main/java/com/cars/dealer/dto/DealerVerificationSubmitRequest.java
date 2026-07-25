package com.cars.dealer.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class DealerVerificationSubmitRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String showroomAddress;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String businessRegNo;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String taxId;

    private List<@NotBlank(message = ValidationMessages.REQUIRED) String> documents;
}
