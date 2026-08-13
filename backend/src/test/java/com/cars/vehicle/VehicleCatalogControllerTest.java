package com.cars.vehicle;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class VehicleCatalogControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void searchMakes_returnsToyota() throws Exception {
        mockMvc.perform(get("/api/vehicle/makes").param("q", "toyota"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").exists());
    }

    @Test
    void mobileCatalog_returnsMakesAndCascadingModels() throws Exception {
        String makeId = mockMvc.perform(get("/api/mobile/v1/catalog/makes").param("q", "toyota"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").exists())
                .andExpect(jsonPath("$[0].name").exists())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String id = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(makeId)
                .get(0)
                .get("id")
                .asText();

        mockMvc.perform(get("/api/mobile/v1/catalog/makes/{makeId}/models", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").exists())
                .andExpect(jsonPath("$[0].name").exists());
    }

    @Test
    void meta_returnsColorsAndYears() throws Exception {
        mockMvc.perform(get("/api/vehicle/meta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colors.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.years.length()").value(org.hamcrest.Matchers.greaterThan(0)));
    }

    @Test
    void profile_returnsSportageCascadeModifications() throws Exception {
        mockMvc.perform(get("/api/vehicle/makes/8/models/121/profile").param("modelName", "Sportage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.generations.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.modifications.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.modifications[0].fuelTypeName").exists())
                .andExpect(jsonPath("$.modifications[0].powerHp").exists());
    }

    @Test
    void meta_returnsGearsMarketsAndExtras() throws Exception {
        mockMvc.perform(get("/api/vehicle/meta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gears.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.markets.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.extras.length()").value(org.hamcrest.Matchers.greaterThan(0)));
    }
}
