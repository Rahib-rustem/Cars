package com.cars.dealer.dto;

import com.cars.dealer.DealerBusinessType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ImporterApplicationRequest(
        @NotBlank @Size(max = 200) String companyName,
        @NotBlank @Size(max = 50) String taxId,
        @Size(max = 100) String businessRegNo,
        /** SHOWROOM or IMPORTER; defaults to IMPORTER when absent. */
        DealerBusinessType businessType,
        /** Required for IMPORTER (per-make order authorization); optional for SHOWROOM. */
        List<@NotBlank @Size(max = 100) String> makes,
        @NotEmpty List<@NotBlank @Size(max = 1000) String> documents
) {}
