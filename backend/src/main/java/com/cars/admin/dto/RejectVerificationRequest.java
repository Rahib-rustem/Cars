package com.cars.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RejectVerificationRequest {
    @NotBlank
    private String reason;
}
