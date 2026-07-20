package com.cars.admin.dto;

import com.cars.car.CreateCarRequest;
import lombok.Data;
import lombok.EqualsAndHashCode;

@Data
@EqualsAndHashCode(callSuper = true)
public class AdminCreateCarRequest extends CreateCarRequest {

    /** Optional — omit for private-seller listings (marketplace style). */
    private Long dealerId;

    /** Optional — assign listing to a registered user when no dealership is selected. */
    private Long userId;
}
