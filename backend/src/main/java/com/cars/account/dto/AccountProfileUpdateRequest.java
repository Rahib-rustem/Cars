package com.cars.account.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AccountProfileUpdateRequest {

    /** Optional. Blank values leave the existing first name unchanged. */
    @Size(max = 80, message = ValidationMessages.SIZE_MAX)
    private String firstName;

    /** Optional. Blank values leave the existing last name unchanged. */
    @Size(max = 80, message = ValidationMessages.SIZE_MAX)
    private String lastName;

    /** Optional. Blank / null means leave unchanged. */
    @Size(max = 255, message = ValidationMessages.SIZE_MAX)
    private String email;
}
