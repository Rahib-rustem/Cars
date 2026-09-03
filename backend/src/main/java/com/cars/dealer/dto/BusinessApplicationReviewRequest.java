package com.cars.dealer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Rejecting a business application always requires a written reason — the applicant
 * needs to know what to fix before reapplying. */
public record BusinessApplicationReviewRequest(@NotBlank @Size(min = 10, max = 2000) String reason) {}
