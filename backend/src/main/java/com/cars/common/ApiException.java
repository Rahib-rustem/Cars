package com.cars.common;

import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.Collections;
import java.util.Map;

@Getter
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;
    private final HttpStatus status;
    private final Map<String, Object> params;

    public ApiException(ErrorCode errorCode, HttpStatus status) {
        this(errorCode, status, Collections.emptyMap());
    }

    public ApiException(ErrorCode errorCode, HttpStatus status, Map<String, Object> params) {
        super(errorCode.getCode());
        this.errorCode = errorCode;
        this.status = status;
        this.params = params == null ? Collections.emptyMap() : Map.copyOf(params);
    }
}
