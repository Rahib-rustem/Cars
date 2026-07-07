package com.cars.dealer;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class DealerVerificationSubmitRequest {
    @NotBlank
    private String showroomAddress;
    private String businessRegNo;
    private String taxId;
    private List<String> documents;
}
