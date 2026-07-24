package com.cars.dealer.dto;

import jakarta.validation.constraints.Size;

public record ImporterApplicationReviewRequest(@Size(max = 2000) String reason) {}
