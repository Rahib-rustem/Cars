package com.cars.account;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AccountProfileUpdateRequest {

    /** Optional. Blank values are rejected when a name update is requested. */
    @Size(max = 80, message = ValidationMessages.SIZE_MAX)
    private String firstName;

    /** Optional. Blank values are rejected when a name update is requested. */
    @Size(max = 80, message = ValidationMessages.SIZE_MAX)
    private String lastName;

    /** Optional. Blank / null means leave unchanged. */
    @Size(max = 255, message = ValidationMessages.SIZE_MAX)
    private String email;
}
