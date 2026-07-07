package com.cars.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RejectCarRequest {
    @NotBlank
    @Size(max = 500)
    private String reason;
}
