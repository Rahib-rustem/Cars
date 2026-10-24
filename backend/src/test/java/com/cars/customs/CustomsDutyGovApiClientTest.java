package com.cars.customs;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Response shapes captured from the live government endpoint on 2026-10-17. */
class CustomsDutyGovApiClientTest {

    private final CustomsDutyGovApiClient client =
            new CustomsDutyGovApiClient(new ObjectMapper(), "https://example.invalid/", 10);

    private static final String SUCCESS = """
            {"code":200,"data":{"usdCourse":"1.7","autoDuty":{"duties":[
              {"code":"20","name":"İdxal gömrük rüsumu","value":0.0},
              {"code":"32","name":"ƏDV","value":6233.4},
              {"code":"01","name":"Gömrük yığımları","value":120.0},
              {"code":"30","name":"Aksiz","value":600.0},
              {"code":"05","name":"Vəsiqə üçün gömrük yığımı","value":30.0},
              {"code":"75","name":"Elektron gömrük xidməti haqqı","value":30.0},
              {"code":"85","name":"Elektron gömrük xidməti üzrə ƏDV","value":5.4},
              {"code":"56","name":"Utilizasiya haqqı","value":400.0},
              {"code":"55","name":"Gömrük ekspertizasının aparılmasına görə gömrük yığımı","value":30.0},
              {"code":"71","name":"Standartlara uyğunluğa dair verilən sertifikat üçün dövlət rüsumu","value":30.0}],
              "total":{"code":"0","name":"Cəmi gömrük ödənişləri","value":7478.8},
              "customsCost":34000.0,"usdCourse":1.7}},"exception":null}
            """;

    @Test
    void parsesSuccessfulBreakdown() {
        Optional<CustomsDutyGovApiClient.GovDutyResult> result = client.parse(SUCCESS, Map.of());

        assertTrue(result.isPresent());
        CustomsDutyGovApiClient.GovDutyResult r = result.get();
        assertEquals(0, new BigDecimal("7478.8").compareTo(r.totalAzn()));
        assertEquals(0, new BigDecimal("34000").compareTo(r.customsValueAzn()));
        assertEquals(0, new BigDecimal("1.7").compareTo(r.usdCourse()));
        assertEquals(10, r.lineItems().size());
        assertEquals("32", r.lineItems().get(1).code());
        assertEquals("ƏDV", r.lineItems().get(1).name());
        assertEquals(0, new BigDecimal("6233.4").compareTo(r.lineItems().get(1).value()));
    }

    @Test
    void lineItemsSumToTotal() {
        CustomsDutyGovApiClient.GovDutyResult r = client.parse(SUCCESS, Map.of()).orElseThrow();
        BigDecimal sum = r.lineItems().stream().map(DutyLineItem::value).reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, r.totalAzn().compareTo(sum));
    }

    @Test
    void validationErrorIsEmpty() {
        String body = """
                {"code":422,"data":null,"exception":{"status":"error","code":null,"errorMessage":null,
                 "validationError":{"engineType":"Mühərrik növü düzgün daxil edilməyib"},"errorParams":null}}
                """;
        assertFalse(client.parse(body, Map.of()).isPresent());
    }

    @Test
    void plainTextRateLimitIsEmpty() {
        assertFalse(client.parse("This request is limited", Map.of()).isPresent());
    }

    @Test
    void emptyBodyIsEmpty() {
        assertFalse(client.parse("", Map.of()).isPresent());
        assertFalse(client.parse(null, Map.of()).isPresent());
    }

    @Test
    void unexpectedShapeIsEmpty() {
        assertFalse(client.parse("{\"code\":200,\"data\":{}}", Map.of()).isPresent());
        assertFalse(client.parse("{\"code\":200,\"data\":{\"autoDuty\":{\"duties\":[]}}}", Map.of()).isPresent());
    }

    @Test
    void storedSnapshotRoundTripsToTypedLines() {
        ObjectMapper mapper = new ObjectMapper();
        List<DutyLineItem> original = List.of(new DutyLineItem("32", "ƏDV", new BigDecimal("6233.4")));

        List<DutyLineItem> back = DutyLineItem.listFrom(mapper.valueToTree(original));

        assertEquals(1, back.size());
        assertEquals("32", back.get(0).code());
        assertEquals("ƏDV", back.get(0).name());
        assertEquals(0, new BigDecimal("6233.4").compareTo(back.get(0).value()));
        assertNull(DutyLineItem.listFrom(null));
        assertNull(DutyLineItem.listFrom(mapper.createObjectNode()));
    }

    @Test
    void unreachableHostIsEmptyNotThrown() {
        CustomsDutyGovApiClient offline =
                new CustomsDutyGovApiClient(new ObjectMapper(), "http://127.0.0.1:1", 2);
        assertFalse(offline.calculate("Petrol", 2000, "01.07.2020", new BigDecimal("20000"), CustomsOrigin.OTHER).isPresent());
    }

    /**
     * Regression (2026-10-18): we sent "Free" (free-trade origin) for every car, which zeroes the
     * import duty — every estimate was ~30% low. Default must be "nonFree".
     */
    @Test
    void sendsOriginAsCommerceType_defaultingToOtherCountries() throws Exception {
        List<String> bodies = new java.util.concurrent.CopyOnWriteArrayList<>();
        com.sun.net.httpserver.HttpServer server =
                com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext(CustomsDutyGovApiClient.CALCULATE_PATH, exchange -> {
            bodies.add(new String(exchange.getRequestBody().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
            byte[] out = SUCCESS.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, out.length);
            exchange.getResponseBody().write(out);
            exchange.close();
        });
        server.start();
        try {
            CustomsDutyGovApiClient local = new CustomsDutyGovApiClient(
                    new ObjectMapper(), "http://127.0.0.1:" + server.getAddress().getPort(), 5);
            assertTrue(local.calculate("Petrol", 2000, "01.07.2020", new BigDecimal("20000"), null).isPresent());
            assertTrue(local.calculate("Petrol", 2000, "01.07.2020", new BigDecimal("20000"), CustomsOrigin.OTHER).isPresent());
            assertTrue(local.calculate("Petrol", 2000, "01.07.2020", new BigDecimal("20000"), CustomsOrigin.FREE_TRADE).isPresent());
        } finally {
            server.stop(0);
        }
        ObjectMapper mapper = new ObjectMapper();
        assertEquals("nonFree", mapper.readTree(bodies.get(0)).path("commerceType").asText());
        assertEquals("nonFree", mapper.readTree(bodies.get(1)).path("commerceType").asText());
        assertEquals("free", mapper.readTree(bodies.get(2)).path("commerceType").asText());
        assertEquals(2000, mapper.readTree(bodies.get(0)).path("engine").asInt());
    }
}
