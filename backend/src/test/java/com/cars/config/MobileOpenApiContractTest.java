package com.cars.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class MobileOpenApiContractTest {

    private static final Path CONTRACT = Path.of("..", "docs", "openapi", "mobile-v1.json");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void checkedInContract_matchesRuntimeContract() throws Exception {
        byte[] response = mockMvc.perform(get("/v3/api-docs/mobile-v1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("Avtoline Mobile API"))
                .andExpect(jsonPath("$.info.version").value("v1"))
                .andExpect(jsonPath("$.components.securitySchemes.mobileBearerAuth.scheme").value("bearer"))
                .andReturn()
                .getResponse()
                .getContentAsByteArray();

        JsonNode runtimeContract = objectMapper.readTree(response);
        if (Boolean.getBoolean("mobile.openapi.update")) {
            Files.createDirectories(CONTRACT.getParent());
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(CONTRACT.toFile(), runtimeContract);
        }

        assertThat(CONTRACT)
                .as("Run scripts/generate-mobile-api.sh after an intentional API contract change")
                .exists();
        assertThat(runtimeContract).isEqualTo(objectMapper.readTree(CONTRACT.toFile()));
    }
}
