package com.cars.customs;

import com.fasterxml.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** One row of the government calculator's breakdown, e.g. code "32" / "ƏDV" / 6233.4 (AZN). */
public record DutyLineItem(String code, String name, BigDecimal value) {

    /** Typed view of the jsonb snapshot stored on a listing; null when there is none. */
    public static List<DutyLineItem> listFrom(JsonNode stored) {
        if (stored == null || !stored.isArray()) {
            return null;
        }
        List<DutyLineItem> items = new ArrayList<>(stored.size());
        for (JsonNode n : stored) {
            items.add(new DutyLineItem(n.path("code").asText(), n.path("name").asText(), n.path("value").decimalValue()));
        }
        return List.copyOf(items);
    }
}
