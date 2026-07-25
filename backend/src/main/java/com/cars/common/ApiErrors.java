package com.cars.common;

import org.springframework.http.HttpStatus;

import java.util.Map;

public final class ApiErrors {

    private ApiErrors() {}

    public static ApiException of(ErrorCode code, HttpStatus status) {
        return new ApiException(code, status);
    }

    public static ApiException of(ErrorCode code, HttpStatus status, Map<String, Object> params) {
        return new ApiException(code, status, params);
    }

    public static ApiException notFound(ErrorCode code) {
        return of(code, HttpStatus.NOT_FOUND);
    }

    public static ApiException notFound(ErrorCode code, String paramKey, Object paramValue) {
        return of(code, HttpStatus.NOT_FOUND, Map.of(paramKey, paramValue));
    }

    public static ApiException badRequest(ErrorCode code) {
        return of(code, HttpStatus.BAD_REQUEST);
    }

    public static ApiException conflict(ErrorCode code) {
        return of(code, HttpStatus.CONFLICT);
    }

    public static ApiException unauthorized(ErrorCode code) {
        return of(code, HttpStatus.UNAUTHORIZED);
    }

    public static ApiException forbidden(ErrorCode code) {
        return of(code, HttpStatus.FORBIDDEN);
    }

    public static ApiException forbidden() {
        return forbidden(ErrorCode.AUTH_FORBIDDEN);
    }

    public static ApiException tooManyRequests(ErrorCode code) {
        return of(code, HttpStatus.TOO_MANY_REQUESTS);
    }

    public static ApiException serviceUnavailable(ErrorCode code) {
        return of(code, HttpStatus.SERVICE_UNAVAILABLE);
    }

    public static ApiException internal() {
        return of(ErrorCode.INTERNAL_ERROR, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
