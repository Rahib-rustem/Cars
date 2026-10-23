package com.cars.vehicle;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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

    /** 2026-10-23 audit: reference data was no-store, so every page refetched it. Runs through
     * the real security filter chain — Spring Security must not overwrite the header. */
    @Test
    void referenceData_isBrowserCacheableFor5Minutes() throws Exception {
        for (String url : new String[]{"/api/vehicle/meta", "/api/vehicle/makes/popular", "/api/vehicle/makes/grouped", "/api/cities"}) {
            mockMvc.perform(get(url))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("max-age=300")))
                    .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("public")));
        }
        // CORS adds its own Vary values (Origin…) — the language must be among them
        mockMvc.perform(get("/api/cities")).andExpect(header().stringValues("Vary", org.hamcrest.Matchers.hasItem("Accept-Language")));
    }

    @Test
    void citySearch_andModelProfiles_stayUncached() throws Exception {
        mockMvc.perform(get("/api/cities").param("search", "Bak"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("max-age=300"))));
        mockMvc.perform(get("/api/vehicle/makes/8/models/121/profile"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("max-age=300"))));
    }
}
