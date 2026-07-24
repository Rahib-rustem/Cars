package com.cars.admin.dto;

import com.cars.dealer.DealerBrandAuthorizationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class DealerBrandAuthorizationRequest {

    @NotBlank
    @Size(max = 100)
    private String make;

    private DealerBrandAuthorizationType authorizationType = DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE;

    @Size(max = 10_000)
    private String documents;

    @Size(max = 2_000)
    private String notes;
}
