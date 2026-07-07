package com.cars.admin.dto;

import com.cars.car.CreateCarRequest;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class AdminCreateCarRequest extends CreateCarRequest {

    @NotNull
    private Long dealerId;
}
