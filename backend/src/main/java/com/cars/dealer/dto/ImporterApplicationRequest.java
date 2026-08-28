package com.cars.dealer.dto;

import com.cars.dealer.DealerBusinessType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ImporterApplicationRequest(
        @NotBlank @Size(max = 100) String firstName,
        @NotBlank @Size(max = 100) String lastName,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(max = 200) String companyName,
        @NotBlank @Size(max = 50) String taxId,
        @Size(max = 100) String businessRegNo,
        @Size(max = 300) String website,
        /** "About the company" — who they are, so admin knows what they're approving. City/address come later, on the salon profile. */
        @NotBlank @Size(max = 2000) String notes,
        /** SHOWROOM or IMPORTER; defaults to SHOWROOM when absent. Public form is salon-only. */
        DealerBusinessType businessType,
        /** Official-make request when officialRequested; required for legacy IMPORTER. */
        List<@NotBlank @Size(max = 100) String> makes,
        @NotEmpty List<@NotBlank @Size(max = 1000) String> documents,
        /** Rəsmi diler müraciəti — makes then become OFFICIAL_REPRESENTATIVE grants on approval. */
        Boolean officialRequested
) {}
