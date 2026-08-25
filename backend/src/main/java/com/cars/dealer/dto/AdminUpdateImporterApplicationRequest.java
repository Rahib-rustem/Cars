package com.cars.dealer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Admin-side correction of a pending business application (e.g. a typo'd tax ID or company
 * name spotted during review) — deliberately excludes businessType, makes, and documents,
 * which carry their own downstream invariants and review flows. businessRegNo isn't collected
 * at this stage (it's a salon-verification-step field), so it's not editable here either. */
public record AdminUpdateImporterApplicationRequest(
        @NotBlank @Size(max = 200) String companyName,
        @NotBlank @Size(max = 50) String taxId,
        @Size(max = 300) String website,
        @NotBlank @Size(max = 2000) String notes
) {}
