package com.cars.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateAdminStaffRequest {

    private String firstName;
    private String lastName;

    @Email
    private String email;

    private String phone;

    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    private Boolean enabled;
    private Long roleId;
}
