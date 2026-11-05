package com.cars.dashboard;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryService;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/** Phase 3 — the salon's inquiry pipeline (status, private note) and quick-reply templates. */
@SpringBootTest
@AutoConfigureMockMvc
class DealerInquiryHttpIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private InquiryService inquiryService;

    private DealerFixture fx;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
    }

    @AfterEach
    void tearDown() {
        fx.cleanUp();
    }

    private MvcResult call(MockHttpServletRequestBuilder req, User as, String json) throws Exception {
        req = req.with(csrf()).cookie(fx.session(as));
        if (json != null) {
            req = req.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return mockMvc.perform(req).andReturn();
    }

    private JsonNode ok(MockHttpServletRequestBuilder req, User as, String json) throws Exception {
        MvcResult r = call(req, as, json);
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return objectMapper.readTree(r.getResponse().getContentAsString());
    }

    private record Thread(Dealer dealer, User buyer, Inquiry inquiry) {
    }

    private Thread thread(String label) {
        Dealer dealer = fx.dealer(label);
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        User buyer = fx.user(Role.BUYER, label + "buyer");
        Inquiry inquiry = inquiryService.postAsBuyer(car.getId(), "Salam, maşın satışdadır?", buyer);
        return new Thread(dealer, buyer, inquiry);
    }

    @Test
    void firstSalonReply_movesNewToContacted_aHandSetStageIsNeverOverwritten() throws Exception {
        Thread t = thread("Pipe");
        JsonNode list = ok(get("/api/dashboard/inquiries"), t.dealer().getUser(), null);
        assertEquals("NEW", list.at("/content/0/dealerStatus").asText());

        ok(post("/api/inquiries/" + t.inquiry().getId() + "/messages"), t.dealer().getUser(), "{\"message\":\"Bəli, satışdadır.\"}");
        assertEquals("CONTACTED", jdbc.queryForObject("SELECT dealer_status FROM inquiries WHERE id = ?", String.class, t.inquiry().getId()));

        ok(patch("/api/dashboard/inquiries/" + t.inquiry().getId()), t.dealer().getUser(), "{\"dealerStatus\":\"NEGOTIATING\"}");
        ok(post("/api/inquiries/" + t.inquiry().getId() + "/messages"), t.dealer().getUser(), "{\"message\":\"Endirim edə bilərik.\"}");
        assertEquals("NEGOTIATING", jdbc.queryForObject("SELECT dealer_status FROM inquiries WHERE id = ?", String.class, t.inquiry().getId()));
    }

    @Test
    void noteAndStatus_areTheSalonsOnly_buyerNeverSeesThem() throws Exception {
        Thread t = thread("Private");
        JsonNode updated = ok(patch("/api/dashboard/inquiries/" + t.inquiry().getId()), t.dealer().getUser(),
                "{\"dealerStatus\":\"SOLD\",\"dealerNote\":\"Cümə günü baxmağa gələcək\"}");
        assertEquals("SOLD", updated.get("dealerStatus").asText());
        assertEquals("Cümə günü baxmağa gələcək", updated.get("dealerNote").asText());

        JsonNode sellerThread = ok(get("/api/inquiries/" + t.inquiry().getId()), t.dealer().getUser(), null);
        assertEquals("SOLD", sellerThread.get("dealerStatus").asText(), "the salon sees it in the thread too");

        for (String url : new String[] {"/api/inquiries/" + t.inquiry().getId(), "/api/buyer/inquiries"}) {
            String body = call(get(url), t.buyer(), null).getResponse().getContentAsString();
            assertFalse(body.contains("dealerStatus"), url + ": " + body);
            assertFalse(body.contains("dealerNote") || body.contains("Cümə günü"), url);
        }
        String mobile = mockMvc.perform(get("/api/mobile/v1/inquiries/" + t.inquiry().getId())
                .header("Authorization", fx.bearer(t.buyer()))).andReturn().getResponse().getContentAsString();
        assertFalse(mobile.contains("dealerNote"), mobile);

        ok(patch("/api/dashboard/inquiries/" + t.inquiry().getId()), t.dealer().getUser(), "{\"dealerNote\":\"  \"}");
        assertEquals(null, jdbc.queryForObject("SELECT dealer_note FROM inquiries WHERE id = ?", String.class, t.inquiry().getId()),
                "an empty note clears it");
    }

    @Test
    void update_rules() throws Exception {
        Thread t = thread("Rules");
        Dealer other = fx.dealer("OtherSalon");
        String url = "/api/dashboard/inquiries/" + t.inquiry().getId();
        assertEquals(404, call(patch(url), other.getUser(), "{\"dealerStatus\":\"SOLD\"}").getResponse().getStatus());
        assertEquals(403, call(patch(url), t.buyer(), "{\"dealerStatus\":\"SOLD\"}").getResponse().getStatus());
        assertEquals(400, call(patch(url), t.dealer().getUser(), "{\"dealerNote\":\"" + "x".repeat(2001) + "\"}").getResponse().getStatus());
        assertEquals(400, call(patch(url), t.dealer().getUser(), "{\"dealerStatus\":\"WON\"}").getResponse().getStatus());
    }

    @Test
    void filterByStatus_andCountsForTheTabs() throws Exception {
        Thread t = thread("Counts");
        Car second = fx.listing(t.dealer(), CarStatus.ACTIVE);
        User buyer2 = fx.user(Role.BUYER, "counts2");
        Inquiry other = inquiryService.postAsBuyer(second.getId(), "Qiyməti?", buyer2);
        ok(patch("/api/dashboard/inquiries/" + other.getId()), t.dealer().getUser(), "{\"dealerStatus\":\"CLOSED\"}");

        JsonNode counts = ok(get("/api/dashboard/inquiries/status-counts"), t.dealer().getUser(), null);
        assertEquals(1, counts.get("NEW").asLong());
        assertEquals(1, counts.get("CLOSED").asLong());
        assertEquals(0, counts.get("SOLD").asLong(), "every status present, zeros included");

        JsonNode closed = ok(get("/api/dashboard/inquiries?status=CLOSED"), t.dealer().getUser(), null);
        assertEquals(1, closed.get("content").size());
        assertEquals(other.getId(), closed.at("/content/0/id").asLong());
    }

    @Test
    void templates_crud_limitAndOwnership() throws Exception {
        Dealer dealer = fx.dealer("Tpl");
        Dealer other = fx.dealer("TplOther");
        JsonNode created = ok(post("/api/dashboard/reply-templates"), dealer.getUser(),
                "{\"title\":\"Satışdadır\",\"body\":\"Salam! Maşın hələ satışdadır, baxmağa gələ bilərsiniz.\"}");
        long id = created.get("id").asLong();
        assertEquals(0, created.get("sortOrder").asInt());

        JsonNode edited = ok(put("/api/dashboard/reply-templates/" + id), dealer.getUser(), "{\"title\":\"Ünvan\",\"body\":\"Bakı, Nərimanov\"}");
        assertEquals("Ünvan", edited.get("title").asText());
        assertEquals(404, call(put("/api/dashboard/reply-templates/" + id), other.getUser(), "{\"title\":\"x\",\"body\":\"y\"}").getResponse().getStatus());
        assertEquals(400, call(post("/api/dashboard/reply-templates"), dealer.getUser(), "{\"title\":\" \",\"body\":\"y\"}").getResponse().getStatus());

        for (int i = 1; i < DealerInquiryService.MAX_TEMPLATES; i++) {
            ok(post("/api/dashboard/reply-templates"), dealer.getUser(), "{\"title\":\"T" + i + "\",\"body\":\"B\"}");
        }
        MvcResult limited = call(post("/api/dashboard/reply-templates"), dealer.getUser(), "{\"title\":\"T21\",\"body\":\"B\"}");
        assertEquals(409, limited.getResponse().getStatus());
        assertTrue(limited.getResponse().getContentAsString().contains("reply_template.limit_reached"));

        assertEquals(204, call(delete("/api/dashboard/reply-templates/" + id), dealer.getUser(), null).getResponse().getStatus());
        assertEquals(19, ok(get("/api/dashboard/reply-templates"), dealer.getUser(), null).size());
        assertEquals(0, ok(get("/api/dashboard/reply-templates"), other.getUser(), null).size());
    }

    @Test
    void mobile_sameService() throws Exception {
        Thread t = thread("Mob");
        String bearer = fx.bearer(t.dealer().getUser());
        MvcResult r = mockMvc.perform(patch("/api/mobile/v1/dashboard/inquiries/" + t.inquiry().getId())
                .header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"dealerStatus\":\"NEGOTIATING\",\"dealerNote\":\"zəng etdim\"}")).andReturn();
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        JsonNode templates = objectMapper.readTree(mockMvc.perform(post("/api/mobile/v1/dashboard/reply-templates")
                .header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Salam\",\"body\":\"Salam!\"}")).andReturn().getResponse().getContentAsString());
        assertEquals("Salam", templates.get("title").asText());

        JsonNode negotiating = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/inquiries?dealerStatus=NEGOTIATING")
                .header("Authorization", bearer)).andReturn().getResponse().getContentAsString());
        assertEquals(t.inquiry().getId(), negotiating.at("/items/0/id").asLong());
        assertEquals("NEGOTIATING", negotiating.at("/items/0/dealerStatus").asText());
        JsonNode none = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/inquiries?dealerStatus=SOLD")
                .header("Authorization", bearer)).andReturn().getResponse().getContentAsString());
        assertEquals(0, none.get("items").size());
        JsonNode buyerFiltered = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/inquiries?dealerStatus=NEGOTIATING")
                .header("Authorization", fx.bearer(t.buyer()))).andReturn().getResponse().getContentAsString());
        assertEquals(0, buyerFiltered.get("items").size(), "a buyer has no salon pipeline");
    }
}
