package com.cars.customs;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Full filter chain: auth rules, CSRF exemption, per-IP throttling, error codes. */
@SpringBootTest(properties = {
        "app.customs.enabled=true",
        "app.customs.public-rate.ip-max=3",
})
@AutoConfigureMockMvc
class CustomsDutyControllerTest {

    private static final AtomicInteger IP_SEQ = new AtomicInteger(1);
    private static final String PETROL_BODY =
            "{\"fuelType\":\"GASOLINE\",\"engineSize\":2000,\"year\":2020,\"price\":20000,\"priceCurrency\":\"USD\"}";

    @Autowired private MockMvc mockMvc;
    @MockitoBean private CustomsDutyGovApiClient govClient;

    /** Fresh client IP per test so the shared throttle counter never leaks between tests. */
    private static RequestPostProcessor freshIp() {
        // TEST-NET-3 (RFC 5737): a public-looking address, so ClientIp takes the remoteAddr branch.
        String ip = "203.0.113." + IP_SEQ.getAndIncrement();
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private void governmentAnswers() {
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.of(
                new CustomsDutyGovApiClient.GovDutyResult(new BigDecimal("7478.8"), new BigDecimal("34000"),
                        new BigDecimal("1.7"), List.of(new DutyLineItem("32", "ƏDV", new BigDecimal("6233.4"))))));
    }

    @Test
    void publicCalculate_anonymousWithoutCsrf_returnsBreakdown() throws Exception {
        governmentAnswers();
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAzn").value(7478.8))
                .andExpect(jsonPath("$.customsValueAzn").value(34000.0))
                .andExpect(jsonPath("$.lineItems[0].code").value("32"))
                .andExpect(jsonPath("$.lineItems[0].name").value("ƏDV"))
                .andExpect(jsonPath("$.approximateYear").value(true))
                .andExpect(jsonPath("$.calculatedAt").exists());
    }

    @Test
    void publicCalculate_originDefaultsToOtherCountries_freeTradeOnlyWhenChosen() throws Exception {
        governmentAnswers();
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isOk());
        org.mockito.Mockito.verify(govClient)
                .calculate(anyString(), anyInt(), anyString(), any(), org.mockito.ArgumentMatchers.eq(CustomsOrigin.OTHER));

        String freeTrade = PETROL_BODY.replace("}", ",\"origin\":\"FREE_TRADE\"}");
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json").content(freeTrade))
                .andExpect(status().isOk());
        org.mockito.Mockito.verify(govClient)
                .calculate(anyString(), anyInt(), anyString(), any(), org.mockito.ArgumentMatchers.eq(CustomsOrigin.FREE_TRADE));
    }

    @Test
    void publicCalculate_throttledPerIp() throws Exception {
        governmentAnswers();
        RequestPostProcessor ip = freshIp();
        for (int i = 0; i < 3; i++) {
            mockMvc.perform(post("/api/customs/calculate").with(ip)
                            .contentType("application/json").content(PETROL_BODY))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(post("/api/customs/calculate").with(ip)
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("customs.calculator_rate_limit"));
        // A different visitor is unaffected.
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isOk());
    }

    @Test
    void publicCalculate_governmentDown_is503NotAZeroFigure() throws Exception {
        when(govClient.calculate(anyString(), anyInt(), anyString(), any(), any())).thenReturn(Optional.empty());
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("customs.calculator_unavailable"));
    }

    @Test
    void publicCalculate_combustionWithoutEngineSize_is400() throws Exception {
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json")
                        .content("{\"fuelType\":\"DIESEL\",\"year\":2020,\"price\":20000}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicCalculate_electricWithoutEngineSize_ok() throws Exception {
        governmentAnswers();
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json")
                        .content("{\"fuelType\":\"ELECTRIC\",\"year\":2024,\"price\":30000,\"priceCurrency\":\"USD\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void publicCalculate_missingFuelType_is400() throws Exception {
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json")
                        .content("{\"engineSize\":2000,\"year\":2020,\"price\":20000}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicCalculate_nonPositivePrice_is400() throws Exception {
        mockMvc.perform(post("/api/customs/calculate").with(freshIp())
                        .contentType("application/json")
                        .content("{\"fuelType\":\"GASOLINE\",\"engineSize\":2000,\"year\":2020,\"price\":0}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void preview_anonymous_isUnauthorized() throws Exception {
        mockMvc.perform(post("/api/customs/preview").with(csrf())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(roles = "BUYER")
    void preview_buyer_isForbidden() throws Exception {
        mockMvc.perform(post("/api/customs/preview").with(csrf())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "DEALER")
    void preview_dealer_returnsBreakdown() throws Exception {
        governmentAnswers();
        mockMvc.perform(post("/api/customs/preview").with(csrf())
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAzn").value(7478.8));
    }

    @Test
    @WithMockUser(roles = "DEALER")
    void preview_stillRequiresCsrf() throws Exception {
        mockMvc.perform(post("/api/customs/preview")
                        .contentType("application/json").content(PETROL_BODY))
                .andExpect(status().isForbidden());
    }
}
