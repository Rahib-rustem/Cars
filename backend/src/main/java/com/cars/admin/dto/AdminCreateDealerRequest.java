package com.cars.admin.dto;

import com.cars.common.ValidationMessages;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminCreateDealerRequest {

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String firstName;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String lastName;

    @Email(message = ValidationMessages.EMAIL)
    @NotBlank(message = ValidationMessages.REQUIRED)
    private String email;

    @NotBlank(message = ValidationMessages.REQUIRED)
    @Size(min = 8, message = ValidationMessages.PASSWORD_MIN)
    private String password;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String phone;

    @NotBlank(message = ValidationMessages.REQUIRED)
    private String companyName;

    @Size(max = 100, message = ValidationMessages.SIZE_MAX)
    private String city;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String website;

    @Size(max = 500, message = ValidationMessages.SIZE_MAX)
    private String address;

    private Boolean officialRepresentative;
}
