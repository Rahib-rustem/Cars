package com.cars.dealer;

import com.cars.common.GlobalExceptionHandler;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Request-body validation for the dealer application DTO. The single-step business
 * (Avtosalon) application only requires {@code companyName} — the applicant name and phone
 * are collected on the account / via OTP, and identity, notes, VÖEN and WhatsApp are all
 * optional. The salon profile's optional email field must still reject a malformed address.
 */
@ExtendWith(MockitoExtension.class)
class DealerControllerValidationTest {

    private MockMvc mockMvc;

    @Mock private DealerService dealerService;
    @Mock private DealerPublicService dealerPublicService;
    @Mock private DealerSalonService dealerSalonService;
    @Mock private BusinessApplicationService businessApplicationService;

    @InjectMocks
    private DealerController dealerController;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(dealerController)
                .setControllerAdvice(new GlobalExceptionHandler())
                // firebase-admin pulls in jackson-dataformat-xml transitively, which makes
                // standalone MockMvc negotiate XML by default when no Accept header is set.
                .setMessageConverters(new MappingJackson2HttpMessageConverter())
                .build();
    }

    @Test
    void submitBusinessApplication_withOnlyCompanyName_accepted() throws Exception {
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Test MMC"
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void submitBusinessApplication_withOptionalFieldsOmitted_accepted() throws Exception {
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "applicantName": "Elnur Test",
                                  "companyName": "Test MMC",
                                  "tagline": "Avtomobillərin xaricdən gətirilməsi"
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void submitBusinessApplication_missingCompanyName_rejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.companyName").value("validation.required"));
    }

    @Test
    void saveSalonDraft_withMalformedEmail_rejected() throws Exception {
        mockMvc.perform(put("/api/dealers/me/salon")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Test Salon",
                                  "email": "not-an-email"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void saveSalonDraft_withoutEmail_allowed() throws Exception {
        mockMvc.perform(put("/api/dealers/me/salon")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Test Salon"
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void submitBusinessApplication_invalidEmail_rejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "not-an-email",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("validation.email"));
    }

    @Test
    void submitBusinessApplication_companyNameOverMax_rejected() throws Exception {
        String tooLong = "N".repeat(201);
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "%s",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """.formatted(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.companyName").value("validation.size_max"));
    }

    @Test
    void submitBusinessApplication_notesOverMax_rejected() throws Exception {
        String tooLong = "A".repeat(2001);
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "%s",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """.formatted(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.notes").value("validation.size_max"));
    }

    @Test
    void submitBusinessApplication_emptyDocuments_allowed() throws Exception {
        mockMvc.perform(post("/api/dealers/me/business-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "whatsapp": "0501234567",
                                  "documents": []
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void saveSalonDraft_descriptionOverMax_rejected() throws Exception {
        String tooLong = "A".repeat(4001);
        mockMvc.perform(put("/api/dealers/me/salon")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Nərgiz Motors MMC",
                                  "description": "%s"
                                }
                                """.formatted(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.description").value("validation.size_max"));
    }

    @Test
    void saveSalonDraft_phoneOverMax_rejected() throws Exception {
        mockMvc.perform(put("/api/dealers/me/salon")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "companyName": "Nərgiz Motors MMC",
                                  "phone": "0501234567890123456789012345678"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").value("validation.size_max"));
    }
}
