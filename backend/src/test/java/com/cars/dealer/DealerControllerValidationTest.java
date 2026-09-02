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
 * Request-body validation for the two dealer application-shape DTOs. Pins down the exact field
 * changes from this session: the business application no longer requires city/address (moved to
 * the salon profile step) but does require "notes" (About the company); the salon profile's new
 * optional email field must still reject a malformed address if one is given.
 */
@ExtendWith(MockitoExtension.class)
class DealerControllerValidationTest {

    private MockMvc mockMvc;

    @Mock private DealerService dealerService;
    @Mock private DealerPublicService dealerPublicService;
    @Mock private DealerSalonService dealerSalonService;
    @Mock private ImporterApplicationService importerApplicationService;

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
    void submitImporterApplication_withoutNotes_rejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Elnur",
                                  "lastName": "Test",
                                  "email": "elnur@example.com",
                                  "companyName": "Test MMC",
                                  "taxId": "1234567",
                                  "businessType": "IMPORTER",
                                  "makes": ["BMW"],
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.notes").value("validation.required"));
    }

    @Test
    void submitImporterApplication_withoutCityOrAddress_noLongerRejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Elnur",
                                  "lastName": "Test",
                                  "email": "elnur@example.com",
                                  "companyName": "Test MMC",
                                  "taxId": "1234567",
                                  "notes": "Biz avtomobil idxal edirik.",
                                  "businessType": "IMPORTER",
                                  "makes": ["BMW"],
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void submitImporterApplication_missingIdentityFields_rejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.firstName").value("validation.required"))
                .andExpect(jsonPath("$.errors.lastName").value("validation.required"))
                .andExpect(jsonPath("$.errors.email").value("validation.required"))
                .andExpect(jsonPath("$.errors.companyName").value("validation.required"))
                .andExpect(jsonPath("$.errors.taxId").value("validation.required"))
                .andExpect(jsonPath("$.errors.notes").value("validation.required"))
                .andExpect(jsonPath("$.errors.whatsapp").value("validation.required"));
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
    void submitImporterApplication_invalidEmail_rejected() throws Exception {
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "not-an-email",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "businessType": "SHOWROOM",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").value("validation.email"));
    }

    @Test
    void submitImporterApplication_companyNameOverMax_rejected() throws Exception {
        String tooLong = "N".repeat(201);
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "%s",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "businessType": "SHOWROOM",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """.formatted(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.companyName").value("validation.size_max"));
    }

    @Test
    void submitImporterApplication_notesOverMax_rejected() throws Exception {
        String tooLong = "A".repeat(2001);
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "%s",
                                  "businessType": "SHOWROOM",
                                  "whatsapp": "0501234567",
                                  "documents": ["https://example.com/doc.pdf"]
                                }
                                """.formatted(tooLong)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.notes").value("validation.size_max"));
    }

    @Test
    void submitImporterApplication_emptyDocuments_allowed() throws Exception {
        mockMvc.perform(post("/api/dealers/me/importer-application")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Rauf",
                                  "lastName": "Əliyev",
                                  "email": "rauf@example.com",
                                  "companyName": "Nərgiz Motors MMC",
                                  "taxId": "1401234561",
                                  "notes": "Bakıda avtomobil satışı.",
                                  "businessType": "SHOWROOM",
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
