package com.cars.admin.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class BatchCreatePermissionsRequest {
    @NotEmpty
    private List<String> keys;
}
