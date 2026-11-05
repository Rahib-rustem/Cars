package com.cars.dealer;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.PriceCurrency;
import com.cars.testsupport.DealerFixture;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Phase 5 over HTTP against real PostgreSQL: the salon's make chips / salon×make storefront /
 * sitemap entries (SEO-*), and the dealer-only market price on "my listings" (MP-*).
 * Case IDs: docs/flows/dealer-seo/CASES.md and docs/flows/dealer-market-price/CASES.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SalonSeoMarketPriceHttpIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;

    private DealerFixture fx;
    /** Unique per run so comparables never mix with other tests' rows. */
    private String make;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
        make = "Mkt" + System.nanoTime();
    }

    @AfterEach
    void tearDown() {
        fx.cleanUp();
    }

    private Car listing(Dealer dealer, String carMake, String model, int price, CarStatus status) {
        Car car = fx.listing(dealer, status);
        car.setMake(carMake);
        car.setModel(model);
        car.setPrice(BigDecimal.valueOf(price));
        car.setPriceCurrency(PriceCurrency.USD);
        return carRepository.save(car);
    }

    private JsonNode json(org.springframework.test.web.servlet.RequestBuilder request) throws Exception {
        return objectMapper.readTree(mockMvc.perform(request).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }

    private Map<Long, JsonNode> byId(JsonNode content) {
        Map<Long, JsonNode> out = new HashMap<>();
        content.forEach(n -> out.put(n.get("id").asLong(), n));
        return out;
    }

    /** SEO-001/002/003: make chips count only live public stock; ?make= narrows case-insensitively. */
    @Test
    void dealerMakesAndMakeFilter() throws Exception {
        Dealer dealer = fx.dealer("Seo");
        String other = make + "b";
        listing(dealer, make, "A", 10000, CarStatus.ACTIVE);
        listing(dealer, make, "B", 11000, CarStatus.ACTIVE);
        listing(dealer, other, "C", 12000, CarStatus.ACTIVE);
        listing(dealer, "Hidden" + make, "D", 13000, CarStatus.DRAFT);
        listing(dealer, "Pending" + make, "E", 13000, CarStatus.PENDING_REVIEW);

        JsonNode makes = json(get("/api/cars/dealer/" + dealer.getId() + "/makes"));
        assertEquals(2, makes.size());
        assertEquals(make, makes.get(0).get("make").asText());
        assertEquals(2, makes.get(0).get("count").asInt());
        assertEquals(other, makes.get(1).get("make").asText());
        assertEquals(1, makes.get(1).get("count").asInt());

        JsonNode filtered = json(get("/api/cars/dealer/" + dealer.getId())
                .param("make", other.toLowerCase()));
        assertEquals(1, filtered.get("totalElements").asInt());
        assertEquals(other, filtered.get("content").get(0).get("make").asText());

        JsonNode all = json(get("/api/cars/dealer/" + dealer.getId()));
        assertEquals(3, all.get("totalElements").asInt());

        // SEO-006: the app's salon screen gets the same chips and filter, anonymously.
        JsonNode mobileMakes = json(get("/api/mobile/v1/dealer/" + dealer.getId() + "/makes"));
        assertEquals(makes, mobileMakes);
        JsonNode mobileFiltered = json(get("/api/mobile/v1/dealer/" + dealer.getId() + "/listings")
                .param("make", other));
        assertEquals(1, mobileFiltered.get("totalItems").asInt());
    }

    /** SEO-004/005: sitemap lists live salons with stock (salon + salon×make), nothing else. */
    @Test
    void sitemapListsLiveSalonsAndTheirMakes() throws Exception {
        Dealer live = fx.dealer("Live");
        listing(live, make, "A", 10000, CarStatus.ACTIVE);
        Dealer empty = fx.dealer("Empty");
        listing(empty, make, "A", 10000, CarStatus.DRAFT);
        Dealer paused = fx.dealer("Paused");
        paused.setSalonStatus(SalonStatus.NONE);
        dealerRepository.save(paused);
        listing(paused, make, "A", 10000, CarStatus.ACTIVE);

        JsonNode dealers = json(get("/api/seo/sitemap")).get("dealers");
        List<String> paths = new ArrayList<>();
        dealers.forEach(n -> paths.add(n.get("path").asText()));

        String makeSlug = make.toLowerCase();
        assertTrue(paths.contains("/avtosalonlar/" + live.getSlug()), paths.toString());
        assertTrue(paths.contains("/avtosalonlar/" + live.getSlug() + "/" + makeSlug), paths.toString());
        assertFalse(paths.stream().anyMatch(p -> p.contains(empty.getSlug())));
        assertFalse(paths.stream().anyMatch(p -> p.contains(paused.getSlug())));
    }

    /** MP-001..004: three positions, available=false, and no field on non-live listings — web and mobile. */
    @Test
    void dealerListShowsMarketPosition() throws Exception {
        Dealer market = fx.dealer("Market");
        for (int i = 0; i < 5; i++) listing(market, make, "X", 30000, CarStatus.ACTIVE);

        Dealer dealer = fx.dealer("Mine");
        Car below = listing(dealer, make, "X", 25000, CarStatus.ACTIVE);
        Car at = listing(dealer, make, "X", 30000, CarStatus.ACTIVE);
        Car above = listing(dealer, make, "X", 34000, CarStatus.ACTIVE);
        Car lonely = listing(dealer, make, "Unique", 30000, CarStatus.ACTIVE);
        Car draft = listing(dealer, make, "X", 30000, CarStatus.DRAFT);

        Map<Long, JsonNode> web = byId(json(get("/api/dashboard/listings")
                .cookie(fx.session(dealer.getUser()))).get("content"));
        assertEquals("BELOW", web.get(below.getId()).at("/marketPrice/position").asText());
        assertEquals("MARKET", web.get(at.getId()).at("/marketPrice/position").asText());
        assertEquals("ABOVE", web.get(above.getId()).at("/marketPrice/position").asText());
        assertEquals(30000, web.get(at.getId()).at("/marketPrice/median").asInt());
        assertEquals(7, web.get(at.getId()).at("/marketPrice/comparableCount").asInt());
        assertEquals("USD", web.get(at.getId()).at("/marketPrice/currency").asText());
        assertFalse(web.get(lonely.getId()).at("/marketPrice/available").asBoolean(true));
        assertFalse(web.get(lonely.getId()).get("marketPrice").has("position"));
        assertFalse(web.get(draft.getId()).has("marketPrice"));

        Map<Long, JsonNode> mobile = byId(json(get("/api/mobile/v1/listings")
                .header("Authorization", fx.bearer(dealer.getUser()))).get("content"));
        assertEquals("BELOW", mobile.get(below.getId()).at("/marketPrice/position").asText());
        assertFalse(mobile.get(draft.getId()).has("marketPrice"));
    }

    /** MP-005: a price change shows the new position at once (the 6 h cache is keyed on price). */
    @Test
    void priceChangeRecomputes() throws Exception {
        Dealer market = fx.dealer("Market2");
        for (int i = 0; i < 5; i++) listing(market, make, "X", 30000, CarStatus.ACTIVE);
        Dealer dealer = fx.dealer("Mine2");
        Car car = listing(dealer, make, "X", 30000, CarStatus.ACTIVE);

        Map<Long, JsonNode> first = byId(json(get("/api/dashboard/listings")
                .cookie(fx.session(dealer.getUser()))).get("content"));
        assertEquals("MARKET", first.get(car.getId()).at("/marketPrice/position").asText());

        jdbc.update("UPDATE cars SET price = 20000 WHERE id = ?", car.getId());
        Map<Long, JsonNode> second = byId(json(get("/api/dashboard/listings")
                .cookie(fx.session(dealer.getUser()))).get("content"));
        assertEquals("BELOW", second.get(car.getId()).at("/marketPrice/position").asText());
    }

    /** MP-006: never on public or buyer responses. */
    @Test
    void marketPriceNeverPublic() throws Exception {
        Dealer market = fx.dealer("Market3");
        for (int i = 0; i < 5; i++) listing(market, make, "X", 30000, CarStatus.ACTIVE);
        Dealer dealer = fx.dealer("Mine3");
        Car car = listing(dealer, make, "X", 30000, CarStatus.ACTIVE);
        // Warm the cache through the dealer's own list first.
        json(get("/api/dashboard/listings").cookie(fx.session(dealer.getUser())));

        assertFalse(json(get("/api/cars/" + car.getId())).has("marketPrice"));
        json(get("/api/cars/dealer/" + dealer.getId())).get("content")
                .forEach(n -> assertFalse(n.has("marketPrice")));
        json(get("/api/cars").param("make", make)).get("content")
                .forEach(n -> assertFalse(n.has("marketPrice")));
        assertFalse(json(get("/api/mobile/v1/catalog/listings/" + car.getId())).has("marketPrice"));
    }
}
