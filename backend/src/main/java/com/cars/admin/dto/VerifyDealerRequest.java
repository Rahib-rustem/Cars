package com.cars.admin.dto;

import com.cars.dealer.DealerTier;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class VerifyDealerRequest {
    @NotNull
    private DealerTier tier;
    private String note;
}
