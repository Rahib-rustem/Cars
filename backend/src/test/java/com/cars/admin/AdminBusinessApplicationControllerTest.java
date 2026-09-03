package com.cars.admin;

import com.cars.common.GlobalExceptionHandler;
import com.cars.dealer.BusinessApplicationService;
import com.cars.report.ListingReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Request-body validation for the admin business-application review endpoints. Pins down two
 * fixes from this session: rejecting an application now requires a written reason (at least 10
 * characters — an admin can no longer reject with no reason or a token one-word reason), and the
 * new admin-edit endpoint validates the same required fields as the applicant's own submission.
 */
@ExtendWith(MockitoExtension.class)
class AdminBusinessApplicationControllerTest {

    private MockMvc mockMvc;

    @Mock private AdminService adminService;
    @Mock private AdminPermissionService adminPermissionService;
    @Mock private BusinessApplicationService businessApplicationService;
    @Mock private ListingReportService listingReportService;

    @InjectMocks
    private AdminController adminController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(adminController)
                .setControllerAdvice(new GlobalExceptionHandler())
                // firebase-admin pulls in jackson-dataformat-xml transitively, which makes
                // standalone MockMvc negotiate XML by default when no Accept header is set.
                .setMessageConverters(new MappingJackson2HttpMessageConverter())
                .build();
    }

    @Test
    void reject_withoutReason_rejected() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558/reject")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.reason").exists());
    }

    @Test
    void reject_withReasonUnderTenChars_rejected() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558/reject")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "qısa"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.reason").exists());
    }

    @Test
    void reject_withValidReason_accepted() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558/reject")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Sənədlər natamamdır, VÖEN oxunmur."}
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void update_missingRequiredFields_rejected() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.companyName").exists())
                .andExpect(jsonPath("$.errors.taxId").exists())
                .andExpect(jsonPath("$.errors.notes").exists());
    }

    @Test
    void update_withValidBody_accepted() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Nissan",
                                  "taxId": "10002304400",
                                  "website": "https://nissan.example.com",
                                  "notes": "Düzəldilmiş qeyd."
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void update_websiteIsOptional_accepted() throws Exception {
        mockMvc.perform(patch("/api/admin/business-applications/558")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Nissan",
                                  "taxId": "10002304400",
                                  "notes": "Düzəldilmiş qeyd."
                                }
                                """))
                .andExpect(status().isOk());
    }
}
