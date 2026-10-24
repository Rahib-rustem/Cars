package com.cars.customs;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Result of one government customs-calculator run. All money values are AZN — the
 * government API converts the USD input price itself (customsCost = priceUsd × usdCourse)
 * and returns every duty line in manat.
 *
 * @param approximateYear always true today: we only store a model year, so the
 *                        manufacture date sent to the government is a mid-year guess
 *                        (see {@link IssueDateApproximator}) and the UI must label the
 *                        figure as an estimate.
 */
public record CustomsDutyEstimate(
        BigDecimal totalAzn,
        BigDecimal customsValueAzn,
        BigDecimal usdCourse,
        List<DutyLineItem> lineItems,
        LocalDateTime calculatedAt,
        boolean approximateYear) {}
