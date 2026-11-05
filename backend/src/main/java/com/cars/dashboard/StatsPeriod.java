package com.cars.dashboard;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;

/** The dashboard's "last 7 / 30 days" switch. */
public enum StatsPeriod {
    D7("7d", 7),
    D30("30d", 30);

    public final String code;
    public final int days;

    StatsPeriod(String code, int days) {
        this.code = code;
        this.days = days;
    }

    public static StatsPeriod parse(String value) {
        if (value == null || value.isBlank()) {
            return D7;
        }
        for (StatsPeriod p : values()) {
            if (p.code.equalsIgnoreCase(value.trim())) {
                return p;
            }
        }
        throw ApiErrors.badRequest(ErrorCode.ANALYTICS_RANGE_INVALID);
    }
}
