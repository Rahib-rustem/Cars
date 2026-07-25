package com.cars.auth.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class OtpSendResponse {
    private String message;
    /** OTP digits — only when OTP_EXPOSE_CODE=true on localhost; never on remote/prod */
    private String code;
}
