package com.cars.content;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;

/**
 * Legacy product name "Cars.az" may still exist in older CMS JSON until V32 migrates rows.
 */
@Slf4j
final class ContentBrandCopy {

    private ContentBrandCopy() {}

    static JsonNode rebrand(JsonNode content, ObjectMapper objectMapper) {
        if (content == null || content.isNull()) {
            return content;
        }
        String text = content.toString();
        String lower = text.toLowerCase();
        if (!lower.contains("cars.az") && !lower.contains("support@avtoline.az")) {
            return content;
        }
        // Temporary support inbox until @avtoline.az mail is provisioned.
        String next = text
                .replace("support@avtoline.az", "support.avtoline@gmail.com")
                .replace("support@cars.az", "support.avtoline@gmail.com")
                .replace("abuse@cars.az", "abuse@avtoline.az")
                .replace("dealers@cars.az", "dealers@avtoline.az")
                .replace("Support@cars.az", "support.avtoline@gmail.com")
                .replace("Cars.az", "Avtoline")
                .replace("cars.az", "Avtoline")
                .replace("CARS.AZ", "Avtoline");
        try {
            return objectMapper.readTree(next);
        } catch (Exception e) {
            log.warn("Failed to rebrand CMS content JSON: {}", e.getMessage());
            return content;
        }
    }
}
