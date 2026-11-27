package com.cars.listingimport;

import com.cars.auth.JwtUtil;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.testsupport.DealerFixture;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/**
 * Dealer bulk import over HTTP against real PostgreSQL — template, preview (every rule), confirm
 * (drafts, idempotency), and that drafts never leak into public views. Case IDs:
 * docs/flows/dealer-import/CASES.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ListingImportHttpIntegrationTest {

    private static final String HEADER = "marka;model;il;qiymet;valyuta;yurus;yanacaq;suretler_qutusu;reng;ban;oturucu;muherrik_hecmi;seher;vin;tesvir;sifarisle";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;

    private DealerFixture fx;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
    }

    @AfterEach
    void tearDown() {
        fx.cleanUp();
    }

    private static byte[] csv(String... rows) {
        return (String.join("\n", HEADER) + "\n" + String.join("\n", rows) + "\n").getBytes(StandardCharsets.UTF_8);
    }

    private MvcResult preview(User as, byte[] bytes, String filename) throws Exception {
        return mockMvc.perform(multipart("/api/dashboard/import/preview")
                .file(new MockMultipartFile("file", filename, "application/octet-stream", bytes))
                .with(csrf()).cookie(fx.session(as))).andReturn();
    }

    private JsonNode previewOk(User as, byte[] bytes, String filename) throws Exception {
        MvcResult r = preview(as, bytes, filename);
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return objectMapper.readTree(r.getResponse().getContentAsString());
    }

    private MvcResult commit(User as, String token) throws Exception {
        return mockMvc.perform(post("/api/dashboard/import/commit").with(csrf()).cookie(fx.session(as))
                .contentType(MediaType.APPLICATION_JSON).content("{\"previewToken\":\"" + token + "\"}")).andReturn();
    }

    private static List<String> codes(JsonNode row) {
        List<String> out = new ArrayList<>();
        row.path("errors").forEach(e -> out.add(e.path("column").asText("") + ":" + e.get("code").asText()));
        return out;
    }

    private static String code(MvcResult r) throws Exception {
        return new ObjectMapper().readTree(r.getResponse().getContentAsString()).path("code").asText();
    }

    // ─── template ───────────────────────────────────────────────────────────

    @Test
    void template_xlsxAndCsv_downloadAndPassUnchanged() throws Exception {
        Dealer dealer = fx.dealer("Tpl");
        for (String format : new String[] {"xlsx", "csv"}) {
            MvcResult t = mockMvc.perform(get("/api/dashboard/import/template?format=" + format)
                    .cookie(fx.session(dealer.getUser()))).andReturn();
            assertEquals(200, t.getResponse().getStatus());
            assertTrue(t.getResponse().getHeader("Content-Disposition").contains("avtoline-elanlar." + format));

            JsonNode body = previewOk(dealer.getUser(), t.getResponse().getContentAsByteArray(), "template." + format);
            assertEquals(1, body.get("okCount").asInt(), format + ": " + body);
            assertEquals("Hyundai Elantra 2021 · 21500 USD", body.at("/rows/0/summary").asText());
        }
    }

    @Test
    void import_isForDealersOnly() throws Exception {
        User buyer = fx.user(Role.BUYER, "nodealer");
        assertEquals(403, preview(buyer, csv("Hyundai;Elantra;2021;21500;USD;48000;Benzin;Avtomat;Ağ;;;;;;;"), "a.csv").getResponse().getStatus());
    }

    // ─── preview rules ──────────────────────────────────────────────────────

    @Test
    void preview_reportsEveryBadCell_withItsReason_andNothingIsCreated() throws Exception {
        Dealer dealer = fx.dealer("Rules");
        JsonNode body = previewOk(dealer.getUser(), csv(
                "Hyundia;Elantra;2021;21500;USD;48000;Benzin;Avtomat;Ağ;;;;;;;",
                "Hyundai;Elantraa;2021;21500;USD;48000;Benzin;Avtomat;Ağ;;;;;;;",
                "Hyundai;Elantra;1890;21500;RUB;-5;Kerosin;Pedal;Narıncı-mavi;Tank;Yan;12;;;;bilmirəm",
                "Hyundai;Elantra;2021;;USD;48000;Benzin;Avtomat;Ağ;;;;;;;",
                "Hyundai;Elantra;2021;21500;USD;48000;Benzin;Avtomat;Ağ;;;;;ABC;;"), "rules.csv");

        assertEquals(0, body.get("okCount").asInt());
        assertEquals(5, body.get("errorCount").asInt());
        assertTrue(body.get("previewToken").isNull(), "no usable row → nothing to confirm");

        JsonNode make = body.at("/rows/0/errors/0");
        assertEquals("import.make_not_found", make.get("code").asText());
        assertEquals("Hyundai", make.get("suggestion").asText(), "closest name is offered, never applied");
        assertEquals("import.model_not_found", body.at("/rows/1/errors/0/code").asText());
        assertEquals("Elantra", body.at("/rows/1/errors/0/suggestion").asText());

        List<String> third = codes(body.at("/rows/2"));
        for (String expected : List.of("il:import.year_range", "valyuta:import.currency_invalid",
                "yurus:import.number_invalid", "yanacaq:import.fuel_invalid",
                "suretler_qutusu:import.transmission_invalid", "reng:import.color_invalid",
                "ban:import.body_invalid", "oturucu:import.drivetrain_invalid",
                "muherrik_hecmi:import.engine_invalid", "sifarisle:import.yes_no_invalid")) {
            assertTrue(third.contains(expected), expected + " in " + third);
        }
        assertEquals(List.of("qiymet:import.required"), codes(body.at("/rows/3")));
        assertEquals("vin", body.at("/rows/4/errors/0/column").asText());
        assertEquals(2, body.at("/rows/0/row").asInt(), "row numbers match the spreadsheet (header = 1)");

        Long drafts = jdbc.queryForObject("SELECT COUNT(*) FROM cars WHERE dealer_id = ?", Long.class, dealer.getId());
        assertEquals(0L, drafts);
    }

    @Test
    void preview_acceptsHowPeopleActuallyType() throws Exception {
        Dealer dealer = fx.dealer("Typing");
        // comma delimiter, lower-case names, spaced thousands, comma decimal, ru fuel, "Robot", "$"
        String header = HEADER.replace(';', ',');
        byte[] file = ("﻿" + header + "\n"
                + "hyundai,elantra,2021,\"21 500\",$,\"48 000\",Бензин,Robot,ağ,sedan,ön,\"1,6\",Gəncə,,,XEYR\n")
                .getBytes(StandardCharsets.UTF_8);

        JsonNode body = previewOk(dealer.getUser(), file, "typed.csv");

        assertEquals(1, body.get("okCount").asInt(), body.toString());
        String token = body.get("previewToken").asText();
        JsonNode result = objectMapper.readTree(commit(dealer.getUser(), token).getResponse().getContentAsString());
        long carId = result.at("/rows/0/carId").asLong();
        Map<String, Object> car = jdbc.queryForMap("SELECT make, model, price, engine_size, transmission, color, body_type, drivetrain, location, condition FROM cars WHERE id = ?", carId);
        assertEquals("Hyundai", car.get("make"));
        assertEquals("Elantra", car.get("model"));
        assertEquals(0, new java.math.BigDecimal("21500").compareTo((java.math.BigDecimal) car.get("price")));
        assertEquals(1600, ((Number) car.get("engine_size")).intValue());
        assertEquals("SEMI_AUTOMATIC", car.get("transmission"));
        assertEquals("Ağ", car.get("color"), "catalog spelling, not what was typed");
        assertEquals("Sedan", car.get("body_type"));
        assertEquals("Ön", car.get("drivetrain"));
        assertEquals("Gəncə", car.get("location"));
        assertEquals("USED", car.get("condition"));
    }

    /** R7 follow-up (2026-11-26): a salon phone stored with spaces must not fail every row on «salon». */
    @Test
    void preview_salonPhoneWithSpaces_stillImports() throws Exception {
        Dealer dealer = fx.dealer("Spaced");
        jdbc.update("UPDATE dealers SET phone = '+994 12 345 67 89' WHERE id = ?", dealer.getId());
        byte[] file = ("\uFEFF" + HEADER + "\n"
                + "Hyundai;Elantra;2021;21500;AZN;48000;Benzin;Avtomat;Ağ;Sedan;Ön;1.6;Bakı;;;Xeyr\n")
                .getBytes(StandardCharsets.UTF_8);

        JsonNode body = previewOk(dealer.getUser(), file, "spaced.csv");

        assertEquals(1, body.get("okCount").asInt(), body.toString());
    }

    /** A salon phone with a code that is not issued is named on the «salon» column, not lost. */
    @Test
    void preview_salonPhoneWithUnissuedCode_isRefusedOnSalon() throws Exception {
        Dealer dealer = fx.dealer("Unissued");
        jdbc.update("UPDATE dealers SET phone = '+994581234567' WHERE id = ?", dealer.getId());
        byte[] file = ("\uFEFF" + HEADER + "\n"
                + "Hyundai;Elantra;2021;21500;AZN;48000;Benzin;Avtomat;Ağ;Sedan;Ön;1.6;Bakı;;;Xeyr\n")
                .getBytes(StandardCharsets.UTF_8);

        JsonNode body = previewOk(dealer.getUser(), file, "unissued.csv");

        assertEquals(0, body.get("okCount").asInt(), body.toString());
        assertEquals("salon", body.at("/rows/0/errors/0/column").asText(), body.toString());
    }

    @Test
    void preview_byOrderNotAllowed_andDuplicateRowsInOneFile() throws Exception {
        Dealer dealer = fx.dealer("Order");
        JsonNode body = previewOk(dealer.getUser(), csv(
                "Hyundai;Elantra;2021;21500;USD;48000;Benzin;Avtomat;Ağ;;;;;;;bəli",
                "Kia;Sportage;2020;25000;USD;30000;Dizel;Avtomat;Qara;;;;;;;",
                "Kia;Sportage;2020;25000;USD;30000;Dizel;Avtomat;Qara;;;;;;;"), "dups.csv");

        assertEquals("import.order_not_allowed", body.at("/rows/0/errors/0/code").asText());
        assertTrue(body.at("/rows/1/ok").asBoolean());
        assertEquals("import.duplicate_in_file", body.at("/rows/2/errors/0/code").asText());
        assertEquals(1, body.get("okCount").asInt());
    }

    @Test
    void preview_fileLevelRefusals() throws Exception {
        Dealer dealer = fx.dealer("Files");
        User u = dealer.getUser();

        MvcResult noPrice = preview(u, "marka;model;il\nKia;Rio;2020\n".getBytes(StandardCharsets.UTF_8), "a.csv");
        assertEquals(400, noPrice.getResponse().getStatus());
        assertEquals("import.header_missing", code(noPrice));
        assertTrue(noPrice.getResponse().getContentAsString().contains("qiymet"), "says which columns are missing");

        assertEquals("import.file_type", code(preview(u, "x".getBytes(StandardCharsets.UTF_8), "a.pdf")));
        assertEquals("import.file_empty", code(preview(u, new byte[0], "a.csv")));
        assertEquals("import.file_empty", code(preview(u, (HEADER + "\n;;;\n").getBytes(StandardCharsets.UTF_8), "a.csv")));
        assertEquals("import.file_too_large", code(preview(u, new byte[2 * 1024 * 1024 + 1], "a.csv")));
        assertEquals("import.file_unreadable", code(preview(u, "not a zip".getBytes(StandardCharsets.UTF_8), "a.xlsx")));

        String row = "Kia;Rio;2020;10000;AZN;1000;Benzin;Mexaniki;Ağ;;;;;;;";
        List<String> rows = new ArrayList<>();
        for (int i = 0; i < 201; i++) {
            rows.add(row.replace("1000;Benzin", (1000 + i) + ";Benzin"));
        }
        MvcResult tooMany = preview(u, csv(rows.toArray(String[]::new)), "big.csv");
        assertEquals(400, tooMany.getResponse().getStatus());
        assertEquals("import.too_many_rows", code(tooMany));

        JsonNode exactly200 = previewOk(u, csv(rows.subList(0, 200).toArray(String[]::new)), "max.csv");
        assertEquals(200, exactly200.get("okCount").asInt());
    }

    // ─── confirm ────────────────────────────────────────────────────────────

    @Test
    void commit_createsDraftsForUsableRowsOnly_andTwiceCreatesNothingTwice() throws Exception {
        Dealer dealer = fx.dealer("Commit");
        JsonNode body = previewOk(dealer.getUser(), csv(
                "Kia;Sportage;2020;25000;USD;30000;Dizel;Avtomat;Qara;;;;;;Təmiz;",
                "Kia;Nope;2020;25000;USD;30000;Dizel;Avtomat;Qara;;;;;;;",
                "Hyundai;Tucson;2022;39000;USD;0;Benzin;Avtomat;Ağ;;;;;;;"), "c.csv");
        String token = body.get("previewToken").asText();

        JsonNode first = objectMapper.readTree(commit(dealer.getUser(), token).getResponse().getContentAsString());
        JsonNode again = objectMapper.readTree(commit(dealer.getUser(), token).getResponse().getContentAsString());

        assertEquals(2, first.get("createdCount").asInt());
        assertEquals(first, again, "second confirm returns the first result");
        List<Map<String, Object>> cars = jdbc.queryForList("SELECT status, condition, contact_name, location FROM cars WHERE dealer_id = ? ORDER BY id", dealer.getId());
        assertEquals(2, cars.size());
        assertTrue(cars.stream().allMatch(c -> "DRAFT".equals(c.get("status"))));
        assertEquals("NEW", cars.get(1).get("condition"), "0 km → new, like the form");
        assertEquals(dealer.getCompanyName(), cars.get(0).get("contact_name"));
        assertEquals("Bakı", cars.get(0).get("location"), "empty city → the salon's city");
        Long notified = jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE user_id = ?", Long.class, dealer.getUser().getId());
        assertEquals(0L, notified, "drafts are silent — no 'submitted for review' notice");
    }

    @Test
    void commit_tokenRules() throws Exception {
        Dealer dealer = fx.dealer("Tokens");
        Dealer other = fx.dealer("Thief");
        String token = previewOk(dealer.getUser(), csv("Kia;Rio;2020;10000;AZN;1000;Benzin;Mexaniki;Ağ;;;;;;;"), "t.csv")
                .get("previewToken").asText();

        assertEquals(404, commit(other.getUser(), token).getResponse().getStatus(), "another dealer's preview");
        assertEquals(404, commit(dealer.getUser(), UUID.randomUUID().toString()).getResponse().getStatus());
        jdbc.update("UPDATE listing_import_previews SET created_at = now() - interval '31 minutes' WHERE token = ?::uuid", token);
        MvcResult expired = commit(dealer.getUser(), token);
        assertEquals(410, expired.getResponse().getStatus());
        assertEquals("import.preview_expired", code(expired));
    }

    @Test
    void preview_rateLimit_twentyPerHour() throws Exception {
        Dealer dealer = fx.dealer("Rate");
        byte[] file = csv("Kia;Rio;2020;10000;AZN;1000;Benzin;Mexaniki;Ağ;;;;;;;");
        for (int i = 0; i < 20; i++) {
            assertEquals(200, preview(dealer.getUser(), file, "r.csv").getResponse().getStatus());
        }
        MvcResult limited = preview(dealer.getUser(), file, "r.csv");
        assertEquals(429, limited.getResponse().getStatus());
        assertEquals("import.rate_limit", code(limited));
    }

    // ─── drafts stay private ────────────────────────────────────────────────

    @Test
    void drafts_neverPublic_butInTheDealersDraftList() throws Exception {
        Dealer dealer = fx.dealer("Private");
        String token = previewOk(dealer.getUser(), csv("Kia;Rio;2020;10000;AZN;1000;Benzin;Mexaniki;Ağ;;;;;;;"), "p.csv")
                .get("previewToken").asText();
        long carId = objectMapper.readTree(commit(dealer.getUser(), token).getResponse().getContentAsString())
                .at("/rows/0/carId").asLong();
        String slug = jdbc.queryForObject("SELECT slug FROM cars WHERE id = ?", String.class, carId);

        assertEquals(404, mockMvc.perform(get("/api/cars/" + carId)).andReturn().getResponse().getStatus());
        assertEquals(404, mockMvc.perform(get("/api/cars/slug/" + slug)).andReturn().getResponse().getStatus());
        assertEquals(404, mockMvc.perform(get("/api/mobile/v1/catalog/listings/" + carId)).andReturn().getResponse().getStatus());
        String list = mockMvc.perform(get("/api/cars?size=100&sort=createdAt,desc")).andReturn().getResponse().getContentAsString();
        assertFalse(list.contains("\"id\":" + carId + ","), "not in the public catalog");
        String salon = mockMvc.perform(get("/api/cars/dealer/" + dealer.getId())).andReturn().getResponse().getContentAsString();
        assertFalse(salon.contains("\"id\":" + carId + ","), "not on the salon's public page");

        JsonNode drafts = objectMapper.readTree(mockMvc.perform(get("/api/dashboard/listings?status=DRAFT")
                .cookie(fx.session(dealer.getUser()))).andReturn().getResponse().getContentAsString());
        assertEquals(carId, drafts.at("/content/0/id").asLong());
        assertEquals("DRAFT", drafts.at("/content/0/status").asText());
    }

    @Test
    void publishingADraft_needsPhotos_likeEveryListing() throws Exception {
        Dealer dealer = fx.dealer("Publish");
        String token = previewOk(dealer.getUser(), csv("Kia;Rio;2020;10000;AZN;1000;Benzin;Mexaniki;Ağ;;;;;;;"), "p.csv")
                .get("previewToken").asText();
        long carId = objectMapper.readTree(commit(dealer.getUser(), token).getResponse().getContentAsString())
                .at("/rows/0/carId").asLong();

        String noPhotos = """
                {"make":"Kia","model":"Rio","year":2020,"price":10000,"priceCurrency":"AZN","mileage":1000,
                 "color":"Ağ","fuelType":"GASOLINE","transmission":"MANUAL","condition":"USED","location":"Bakı",
                 "contactName":"x","contactPhone":"+994501112233"}""";
        MvcResult refused = mockMvc.perform(put("/api/cars/" + carId).with(csrf()).cookie(fx.session(dealer.getUser()))
                .contentType(MediaType.APPLICATION_JSON).content(noPhotos)).andReturn();
        assertEquals(400, refused.getResponse().getStatus());
        assertEquals(CarStatus.DRAFT, carRepository.findById(carId).orElseThrow().getStatus(), "still a draft");
        assertTrue(refused.getResponse().getContentAsString().contains("photos_required"),
                refused.getResponse().getContentAsString());
    }
}
