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
    void meta_returnsColorsAndYears() throws Exception {
        mockMvc.perform(get("/api/vehicle/meta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colors.length()").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.years.length()").value(org.hamcrest.Matchers.greaterThan(0)));
    }

    @Test
    void variantsForModel_returnsEngineAndPower() throws Exception {
        mockMvc.perform(get("/api/vehicle/makes/8/models/121/variants"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fuelType").exists())
                .andExpect(jsonPath("$[0].power").exists())
                .andExpect(jsonPath("$[0].transmission").exists());
    }
}
