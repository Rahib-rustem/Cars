package com.cars.admin.dto;

import jakarta.validation.constraints.Email;
import lombok.Data;

@Data
public class AdminUpdateDealerRequest {

    private String firstName;
    private String lastName;

    @Email
    private String email;

    private String phone;
    private String password;
    private Boolean enabled;

    private String companyName;
    private String city;
    private String website;
    private String address;
}
