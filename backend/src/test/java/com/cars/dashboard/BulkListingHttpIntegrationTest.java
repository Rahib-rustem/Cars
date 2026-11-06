package com.cars.dashboard;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.stream.Collectors;
import java.util.stream.LongStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** Task 2.4 — bulk actions over HTTP, real PostgreSQL. */
@SpringBootTest
@AutoConfigureMockMvc
class BulkListingHttpIntegrationTest {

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

    private MvcResult bulk(User as, String json) throws Exception {
        return mockMvc.perform(post("/api/dashboard/listings/bulk").with(csrf()).cookie(fx.session(as))
                .contentType(MediaType.APPLICATION_JSON).content(json)).andReturn();
    }

    private JsonNode bulkOk(User as, String json) throws Exception {
        MvcResult r = bulk(as, json);
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return objectMapper.readTree(r.getResponse().getContentAsString());
    }

    private static JsonNode item(JsonNode body, long id) {
        for (JsonNode n : body.get("results")) {
            if (n.get("id").asLong() == id) {
                return n;
            }
        }
        throw new AssertionError("no result for " + id + " in " + body);
    }

    @Test
    void markSold_onlyLiveListings_othersFailAlone() throws Exception {
        Dealer dealer = fx.dealer("Sold");
        Dealer other = fx.dealer("Stranger");
        Car live = fx.listing(dealer, CarStatus.ACTIVE);
        Car pending = fx.listing(dealer, CarStatus.PENDING_REVIEW);
        Car foreign = fx.listing(other, CarStatus.ACTIVE);

        JsonNode body = bulkOk(dealer.getUser(), "{\"action\":\"MARK_SOLD\",\"ids\":[" + live.getId() + "," + pending.getId() + "," + foreign.getId() + "]}");

        assertEquals(1, body.get("okCount").asInt());
        assertTrue(item(body, live.getId()).get("ok").asBoolean());
        assertEquals("listing.bulk_not_applicable", item(body, pending.getId()).get("errorCode").asText());
        assertEquals("listing.not_owned", item(body, foreign.getId()).get("errorCode").asText());
        assertEquals(CarStatus.SOLD, carRepository.findById(live.getId()).orElseThrow().getStatus());
        assertEquals(CarStatus.ACTIVE, carRepository.findById(foreign.getId()).orElseThrow().getStatus(), "never touches another dealer's listing");
    }

    @Test
    void changePrice_percentAndAmount_roundedToWholeUnits_andReReviewed() throws Exception {
        Dealer dealer = fx.dealer("Price");
        Car a = fx.listing(dealer, CarStatus.ACTIVE); // 32 500
        Car b = fx.listing(dealer, CarStatus.ACTIVE);
        jdbc.update("UPDATE cars SET price = 999 WHERE id = ?", b.getId());

        JsonNode pct = bulkOk(dealer.getUser(), "{\"action\":\"CHANGE_PRICE\",\"ids\":[" + a.getId() + "],\"price\":{\"mode\":\"PERCENT\",\"value\":-5}}");
        assertEquals(0, new BigDecimal("30875").compareTo(item(pct, a.getId()).get("newPrice").decimalValue()));
        // Back through review: PENDING_REVIEW, or already REJECTED when the async check finished first
        // (the fixture listing has no photos) — never still ACTIVE with the new price unreviewed.
        assertTrue(java.util.Set.of(CarStatus.PENDING_REVIEW, CarStatus.REJECTED)
                .contains(carRepository.findById(a.getId()).orElseThrow().getStatus()));

        JsonNode amount = bulkOk(dealer.getUser(), "{\"action\":\"CHANGE_PRICE\",\"ids\":[" + b.getId() + "],\"price\":{\"mode\":\"AMOUNT\",\"value\":-1000}}");
        assertEquals("listing.bulk_price_invalid", item(amount, b.getId()).get("errorCode").asText(), "price would go below zero");
        assertEquals(0, new BigDecimal("999").compareTo(carRepository.findById(b.getId()).orElseThrow().getPrice()));

        assertEquals(400, bulk(dealer.getUser(), "{\"action\":\"CHANGE_PRICE\",\"ids\":[" + a.getId() + "]}").getResponse().getStatus(),
                "price change without a price");
    }

    @Test
    void bump_respectsTheDailyCooldown_withTheTimeItFreesUp() throws Exception {
        Dealer dealer = fx.dealer("Bump");
        Car fresh = fx.listing(dealer, CarStatus.ACTIVE);
        JsonNode body = bulkOk(dealer.getUser(), "{\"action\":\"BUMP\",\"ids\":[" + fresh.getId() + "]}");
        JsonNode result = item(body, fresh.getId());
        assertFalse(result.get("ok").asBoolean(), "created just now — 24 h not over");
        assertEquals("listing.bump_not_eligible", result.get("errorCode").asText());
        assertTrue(result.at("/params/nextEligibleAt").isTextual());

        Car pending = fx.listing(dealer, CarStatus.PENDING_REVIEW);
        JsonNode wrongStatus = bulkOk(dealer.getUser(), "{\"action\":\"BUMP\",\"ids\":[" + pending.getId() + "]}");
        assertEquals("listing.bulk_not_applicable", item(wrongStatus, pending.getId()).get("errorCode").asText(),
                "a pending listing is not 'someone else's' — the reason is its status");
    }

    @Test
    void delete_andTheLimits() throws Exception {
        Dealer dealer = fx.dealer("Delete");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        JsonNode body = bulkOk(dealer.getUser(), "{\"action\":\"DELETE\",\"ids\":[" + car.getId() + "," + car.getId() + "]}");
        assertEquals(1, body.get("results").size(), "duplicate ids are applied once");
        assertFalse(carRepository.findById(car.getId()).isPresent());

        String ids = LongStream.rangeClosed(1, 101).mapToObj(Long::toString).collect(Collectors.joining(","));
        MvcResult tooMany = bulk(dealer.getUser(), "{\"action\":\"DELETE\",\"ids\":[" + ids + "]}");
        assertEquals(400, tooMany.getResponse().getStatus());
        assertTrue(tooMany.getResponse().getContentAsString().contains("listing.bulk_too_many"));

        User buyer = fx.user(Role.BUYER, "bulkbuyer");
        assertEquals(403, bulk(buyer, "{\"action\":\"DELETE\",\"ids\":[1]}").getResponse().getStatus());
    }

    @Test
    void mobile_sameService_dealersOnly() throws Exception {
        Dealer dealer = fx.dealer("MobBulk");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        MvcResult ok = mockMvc.perform(post("/api/mobile/v1/listings/bulk").header("Authorization", fx.bearer(dealer.getUser()))
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"MARK_SOLD\",\"ids\":[" + car.getId() + "]}")).andReturn();
        assertEquals(200, ok.getResponse().getStatus(), ok.getResponse().getContentAsString());
        assertEquals(CarStatus.SOLD, carRepository.findById(car.getId()).orElseThrow().getStatus());

        User buyer = fx.user(Role.BUYER, "mobbuyer");
        MvcResult refused = mockMvc.perform(post("/api/mobile/v1/listings/bulk").header("Authorization", fx.bearer(buyer))
                .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"MARK_SOLD\",\"ids\":[" + car.getId() + "]}")).andReturn();
        assertEquals(403, refused.getResponse().getStatus());
    }
}
