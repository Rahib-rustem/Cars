package com.cars.customs;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Calls the State Customs Committee's public vehicle duty calculator
 * ({@code POST /api/v1/dictionaries/calAutoDutyv2}, the endpoint e.customs.gov.az's own
 * calculator page uses; listed under open-data → "Servislər (API)"). No auth, no key.
 *
 * <p>Request shape: {@code {"autoType":"Car","engineType":"Petrol","engine":2000,
 * "commerceType":"nonFree","issueDate":"01.07.2020","price":20000}} — price in USD, engine in cc.
 * {@code commerceType} is the car's origin ({@link CustomsOrigin}); "free" zeroes the import duty.
 * Response money values are AZN. Validation failures come back as body {@code "code":422}.
 *
 * <p>Never throws: any network/timeout/parse/validation failure is logged and returned as
 * {@link Optional#empty()}, because this sits inside listing save and must not break it.
 * The endpoint is rate-limited by the government ("This request is limited" plain-text body).
 */
@Component
@Slf4j
public class CustomsDutyGovApiClient {

    static final String CALCULATE_PATH = "/api/v1/dictionaries/calAutoDutyv2";
    private static final String TOTAL_CODE = "0";

    private final ObjectMapper objectMapper;
    private final String baseUrl;
    private final Duration timeout;
    private final HttpClient httpClient;

    public CustomsDutyGovApiClient(
            ObjectMapper objectMapper,
            @Value("${app.customs.api.base-url:https://c2b-fbusiness.customs.gov.az}") String baseUrl,
            @Value("${app.customs.api.timeout-seconds:10}") long timeoutSeconds) {
        this.objectMapper = objectMapper;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.timeout = Duration.ofSeconds(timeoutSeconds);
        this.httpClient = HttpClient.newBuilder().connectTimeout(timeout).build();
    }

    /** Raw government result before our metadata (timestamp, approximation flag) is attached. */
    record GovDutyResult(BigDecimal totalAzn, BigDecimal customsValueAzn, BigDecimal usdCourse,
                         List<DutyLineItem> lineItems) {}

    Optional<GovDutyResult> calculate(String engineType, int engineCc, String issueDate, BigDecimal priceUsd,
                                      CustomsOrigin origin) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("autoType", "Car");
        body.put("engineType", engineType);
        body.put("engine", engineCc);
        body.put("commerceType", CustomsOrigin.orDefault(origin).apiValue());
        body.put("issueDate", issueDate);
        body.put("price", priceUsd);
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + CALCULATE_PATH))
                    .timeout(timeout)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .header("Origin", "https://e.customs.gov.az")
                    .header("Referer", "https://e.customs.gov.az/")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 400) {
                log.warn("customs API HTTP {} for {}", response.statusCode(), body);
                return Optional.empty();
            }
            return parse(response.body(), body);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("customs API call interrupted for {}", body);
            return Optional.empty();
        } catch (Exception ex) {
            log.warn("customs API unavailable for {}: {}", body, ex.toString());
            return Optional.empty();
        }
    }

    Optional<GovDutyResult> parse(String responseBody, Map<String, Object> requestForLog) {
        JsonNode root;
        try {
            root = objectMapper.readTree(responseBody);
        } catch (Exception ex) {
            // Rate-limit responses are plain text ("This request is limited"), not JSON.
            log.warn("customs API non-JSON response for {}: {}", requestForLog,
                    responseBody == null ? "<empty>" : responseBody.substring(0, Math.min(120, responseBody.length())));
            return Optional.empty();
        }
        if (root.path("code").asInt(0) != 200) {
            log.warn("customs API rejected {}: {}", requestForLog, root.path("exception"));
            return Optional.empty();
        }
        JsonNode autoDuty = root.path("data").path("autoDuty");
        JsonNode total = autoDuty.path("total");
        if (!autoDuty.path("duties").isArray() || !total.has("value")) {
            log.warn("customs API unexpected shape for {}: {}", requestForLog, root);
            return Optional.empty();
        }
        List<DutyLineItem> lines = new ArrayList<>();
        for (JsonNode duty : autoDuty.path("duties")) {
            String code = duty.path("code").asText();
            if (TOTAL_CODE.equals(code)) {
                continue;
            }
            lines.add(new DutyLineItem(code, duty.path("name").asText(), duty.path("value").decimalValue()));
        }
        return Optional.of(new GovDutyResult(
                total.path("value").decimalValue(),
                autoDuty.path("customsCost").decimalValue(),
                autoDuty.path("usdCourse").decimalValue(),
                List.copyOf(lines)));
    }
}
