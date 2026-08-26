package com.cars.seo;

import com.cars.seo.dto.SeoLandingEntry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * /hubs/make/{makeSlug}/models sits next to /hubs/make/{makeSlug}/{modelSlug}, so the two
 * patterns overlap. Spring ranks the literal segment above the variable one — these tests
 * pin that down so the mesh endpoint can never start swallowing real model hubs (or vice
 * versa) after a mapping change.
 */
class SeoControllerRoutingTest {

    private SeoService seoService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        seoService = mock(SeoService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new SeoController(seoService)).build();
    }

    @Test
    void modelsSegmentRoutesToTheMeshEndpoint() throws Exception {
        when(seoService.getModelsForMake("mercedes")).thenReturn(List.of());

        mockMvc.perform(get("/api/seo/hubs/make/mercedes/models"))
                .andExpect(status().isOk());

        verify(seoService).getModelsForMake("mercedes");
        verify(seoService, never()).resolveModelHub(any(), any());
    }

    @Test
    void realModelSlugStillRoutesToTheModelHub() throws Exception {
        when(seoService.resolveModelHub("mercedes", "c-220")).thenReturn(Optional.of(
                SeoLandingEntry.model(
                        "Mercedes", "mercedes", "C 220", "c-220",
                        "/elanlar/marka/mercedes/c-220", 1, LocalDateTime.now()
                )
        ));

        mockMvc.perform(get("/api/seo/hubs/make/mercedes/c-220"))
                .andExpect(status().isOk());

        verify(seoService).resolveModelHub("mercedes", "c-220");
        verify(seoService, never()).getModelsForMake(any());
    }

    /** Same overlap one level deeper: /hubs/make/{make}/{model}/years vs .../{year}. */
    @Test
    void yearsSegmentRoutesToTheMeshEndpoint() throws Exception {
        when(seoService.getYearsForModel("bmw", "320")).thenReturn(List.of());

        mockMvc.perform(get("/api/seo/hubs/make/bmw/320/years"))
                .andExpect(status().isOk());

        verify(seoService).getYearsForModel("bmw", "320");
        verify(seoService, never()).resolveYearHub(any(), any(), any());
    }

    @Test
    void realYearStillRoutesToTheYearHub() throws Exception {
        when(seoService.resolveYearHub("bmw", "320", "2009")).thenReturn(Optional.of(
                SeoLandingEntry.year(
                        "BMW", "bmw", "320", "320", 2009,
                        "/elanlar/marka/bmw/320/2009", 17, LocalDateTime.now()
                )
        ));

        mockMvc.perform(get("/api/seo/hubs/make/bmw/320/2009"))
                .andExpect(status().isOk());

        verify(seoService).resolveYearHub("bmw", "320", "2009");
        verify(seoService, never()).getYearsForModel(any(), any());
    }
}
