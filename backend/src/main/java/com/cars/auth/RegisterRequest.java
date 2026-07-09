package com.cars.auth;

import com.cars.common.ValidationMessages;
import com.cars.common.validation.DealerCompanyNameRequired;
import com.cars.common.validation.HasRoleAndCompanyName;
import com.cars.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
@DealerCompanyNameRequired
public class RegisterRequest implements HasRoleAndCompanyName {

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

    private Role role = Role.BUYER;

    private String companyName;
}
