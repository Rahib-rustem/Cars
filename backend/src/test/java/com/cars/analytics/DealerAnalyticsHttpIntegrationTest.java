package com.cars.analytics;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.PlatformTransactionManager;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Dealer analytics end to end over HTTP against real PostgreSQL: the counters behind a buyer's
 * view / phone reveal / favorite / inquiry, and the dashboard endpoints that read them back.
 * Case IDs: docs/flows/dealer-analytics/CASES.md.
 */
@SpringBootTest
@AutoConfigureMockMvc
class DealerAnalyticsHttpIntegrationTest {

    private static final AtomicInteger IP = new AtomicInteger(1);

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private InquiryService inquiryService;
    @Autowired private PlatformTransactionManager transactionManager;

    private DealerFixture fx;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
    }

    @AfterEach
    void tearDown() {
        fx.cleanUp();
    }

    private static String newIp() {
        return "198.51." + (IP.incrementAndGet() % 250) + "." + (1 + IP.get() % 250);
    }

    private long counter(Long carId, String column) {
        Long v = jdbc.queryForObject("SELECT COALESCE(SUM(" + column + "), 0) FROM listing_daily_stats WHERE car_id = ?",
                Long.class, carId);
        return v == null ? 0 : v;
    }

    private void view(Long carId, String ip) throws Exception {
        mockMvc.perform(post("/api/cars/" + carId + "/view").with(csrf()).header("X-Forwarded-For", ip));
    }

    private int reveal(Long carId, User viewer) throws Exception {
        var req = get("/api/cars/" + carId + "/contact-phone").header("X-Forwarded-For", newIp());
        if (viewer != null) {
            req = req.cookie(fx.session(viewer));
        }
        return mockMvc.perform(req).andReturn().getResponse().getStatus();
    }

    private JsonNode getJson(String url, User as) throws Exception {
        MvcResult r = mockMvc.perform(get(url).cookie(fx.session(as))).andReturn();
        assertEquals(200, r.getResponse().getStatus(), url + " → " + r.getResponse().getContentAsString());
        return objectMapper.readTree(r.getResponse().getContentAsString());
    }

    // ─── counters (Task 1.1) ────────────────────────────────────────────────

    @Test
    void view_countsOncePerIpWindow_onTodaysBakuRow() throws Exception {
        Dealer dealer = fx.dealer("Views");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        String ip = newIp();

        view(car.getId(), ip);
        view(car.getId(), ip);
        view(car.getId(), newIp());

        assertEquals(2, counter(car.getId(), "views"), "same IP inside the dedupe window counts once");
        LocalDate day = jdbc.queryForObject("SELECT day FROM listing_daily_stats WHERE car_id = ?", LocalDate.class, car.getId());
        assertEquals(LocalDate.now(AnalyticsDays.BAKU), day);
        assertEquals(2, (int) carRepository.findById(car.getId()).orElseThrow().getViewCount(),
                "the lifetime counter and the daily one agree");
    }

    @Test
    void view_ofAListingNotPublic_isNotCounted() throws Exception {
        Dealer dealer = fx.dealer("Pending");
        Car car = fx.listing(dealer, CarStatus.PENDING_REVIEW);

        view(car.getId(), newIp());

        assertEquals(0, counter(car.getId(), "views"));
    }

    @Test
    void phoneReveal_countsBuyersAndAnonymous_notTheOwnerOrAnAdmin() throws Exception {
        Dealer dealer = fx.dealer("Reveal");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        User buyer = fx.user(Role.BUYER, "buyer");
        User admin = fx.user(Role.ADMIN, "admin");

        assertEquals(200, reveal(car.getId(), null));
        assertEquals(200, reveal(car.getId(), buyer));
        assertEquals(200, reveal(car.getId(), dealer.getUser()));
        assertEquals(200, reveal(car.getId(), admin));

        assertEquals(2, counter(car.getId(), "phone_reveals"));
    }

    @Test
    void recorder_parallelIncrements_loseNothing() throws Exception {
        Dealer dealer = fx.dealer("Parallel");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        ListingStatsRecorder recorder = new ListingStatsRecorder(jdbc, transactionManager);
        ExecutorService pool = Executors.newFixedThreadPool(8);
        for (int i = 0; i < 50; i++) {
            pool.submit(() -> recorder.view(car.getId()));
        }
        pool.shutdown();
        assertTrue(pool.awaitTermination(30, TimeUnit.SECONDS));

        assertEquals(50, counter(car.getId(), "views"));
    }

    @Test
    void recorder_writesTheBakuDay_notTheServersDay() {
        Dealer dealer = fx.dealer("Midnight");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        // 2026-03-01 20:30 UTC is already 2026-03-02 00:30 in Baku (UTC+4).
        Clock clock = Clock.fixed(Instant.parse("2026-03-01T20:30:00Z"), AnalyticsDays.BAKU);
        new ListingStatsRecorder(jdbc, transactionManager, clock).view(car.getId());

        LocalDate day = jdbc.queryForObject("SELECT day FROM listing_daily_stats WHERE car_id = ?", LocalDate.class, car.getId());
        assertEquals(LocalDate.of(2026, 3, 2), day);
    }

    @Test
    void recorder_onAMissingListing_neverThrows() {
        // FK violation inside the recorder's own transaction — logged, swallowed.
        new ListingStatsRecorder(jdbc, transactionManager).view(Long.MAX_VALUE);
        assertEquals(0, counter(Long.MAX_VALUE, "views"));
    }

    // ─── dashboard API (Task 1.2) ───────────────────────────────────────────

    @Test
    void stats_periodWindows_currentAndPrevious() throws Exception {
        Dealer dealer = fx.dealer("Totals");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        jdbc.update("INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES (?, ?, 10, 2), (?, ?, 4, 1), (?, ?, 100, 50)",
                car.getId(), today, car.getId(), today.minusDays(8), car.getId(), today.minusDays(40));
        User buyer = fx.user(Role.BUYER, "fan");
        jdbc.update("INSERT INTO favorites (user_id, car_id, created_at) VALUES (?, ?, ?)", buyer.getId(), car.getId(), LocalDateTime.now());
        inquiryService.postAsBuyer(car.getId(), "Salam, maşın satışdadır?", buyer);

        JsonNode week = getJson("/api/dashboard/stats?period=7d", dealer.getUser());
        assertEquals("7d", week.get("period").asText());
        assertEquals(10, week.at("/current/views").asLong());
        assertEquals(2, week.at("/current/phoneReveals").asLong());
        assertEquals(1, week.at("/current/favorites").asLong());
        assertEquals(1, week.at("/current/inquiries").asLong());
        assertEquals(4, week.at("/previous/views").asLong(), "day -8 is in the previous 7-day window");

        JsonNode month = getJson("/api/dashboard/stats?period=30d", dealer.getUser());
        assertEquals(14, month.at("/current/views").asLong());
        assertEquals(100, month.at("/previous/views").asLong(), "day -40 is in the previous 30-day window");
        assertTrue(month.has("activeListings"), "the original four fields stay for older app versions");

        int bad = mockMvc.perform(get("/api/dashboard/stats?period=1y").cookie(fx.session(dealer.getUser())))
                .andReturn().getResponse().getStatus();
        assertEquals(400, bad);
    }

    @Test
    void listingStats_everyDayPresent_andTotals() throws Exception {
        Dealer dealer = fx.dealer("Daily");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        jdbc.update("INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES (?, ?, 7, 3)", car.getId(), today.minusDays(2));

        JsonNode body = getJson("/api/dashboard/listings/" + car.getId() + "/stats?from=" + today.minusDays(6) + "&to=" + today,
                dealer.getUser());
        assertEquals("Kia Sportage 2021", body.get("carTitle").asText());
        assertEquals(7, body.get("days").size());
        assertEquals(today.minusDays(2).toString(), body.at("/days/4/day").asText());
        assertEquals(7, body.at("/days/4/views").asLong());
        assertEquals(0, body.at("/days/0/views").asLong());
        assertEquals(7, body.at("/totals/views").asLong());
        assertEquals(3, body.at("/totals/phoneReveals").asLong());

        JsonNode defaults = getJson("/api/dashboard/listings/" + car.getId() + "/stats", dealer.getUser());
        assertEquals(30, defaults.get("days").size(), "no range → last 30 days");

        JsonNode lastWeek = getJson("/api/dashboard/listings/" + car.getId() + "/stats?days=7", dealer.getUser());
        assertEquals(7, lastWeek.get("days").size());
        assertEquals(today.toString(), lastWeek.get("to").asText(), "days=N ends today in Baku");
    }

    @Test
    void listingStats_rangeRules_andOwnership() throws Exception {
        Dealer dealer = fx.dealer("Owner");
        Dealer other = fx.dealer("Other");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        User buyer = fx.user(Role.BUYER, "nosy");
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        String url = "/api/dashboard/listings/" + car.getId() + "/stats";

        assertEquals(400, status(url + "?from=" + today + "&to=" + today.minusDays(1), dealer.getUser()));
        assertEquals(400, status(url + "?from=" + today.minusDays(90) + "&to=" + today, dealer.getUser()), "91 days");
        assertEquals(200, status(url + "?from=" + today.minusDays(89) + "&to=" + today, dealer.getUser()), "90 days");
        assertEquals(400, status(url + "?days=0", dealer.getUser()));
        assertEquals(400, status(url + "?days=91", dealer.getUser()));
        assertEquals(200, status(url + "?days=90", dealer.getUser()));
        assertEquals(404, status(url, other.getUser()), "another dealer's listing looks missing");
        assertEquals(403, status(url, buyer));
    }

    @Test
    void myListings_carryStats30d_publicDetailDoesNot() throws Exception {
        Dealer dealer = fx.dealer("Cards");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        jdbc.update("INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES (?, ?, 5, 1), (?, ?, 9, 9)",
                car.getId(), today.minusDays(29), car.getId(), today.minusDays(30));

        JsonNode page = getJson("/api/dashboard/listings", dealer.getUser());
        JsonNode row = page.get("content").get(0);
        assertEquals(5, row.at("/stats30d/views").asLong(), "day -30 is outside the 30-day window");
        assertEquals(1, row.at("/stats30d/phoneReveals").asLong());

        MvcResult pub = mockMvc.perform(get("/api/cars/" + car.getId())).andReturn();
        JsonNode detail = objectMapper.readTree(pub.getResponse().getContentAsString());
        assertFalse(detail.has("stats30d"), "analytics never leave the dealer's dashboard");
    }

    @Test
    void mobileApi_sameNumbers() throws Exception {
        Dealer dealer = fx.dealer("Mobile");
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        jdbc.update("INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES (?, ?, 6, 2)", car.getId(), today);
        String bearer = fx.bearer(dealer.getUser());

        JsonNode stats = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/dashboard/stats?period=7d")
                .header("Authorization", bearer)).andReturn().getResponse().getContentAsString());
        assertEquals(6, stats.at("/current/views").asLong());

        JsonNode daily = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/dashboard/listings/" + car.getId() + "/stats?days=7")
                .header("Authorization", bearer)).andReturn().getResponse().getContentAsString());
        assertEquals(6, daily.at("/totals/views").asLong());

        JsonNode mine = objectMapper.readTree(mockMvc.perform(get("/api/mobile/v1/listings")
                .header("Authorization", bearer)).andReturn().getResponse().getContentAsString());
        assertEquals(6, mine.at("/items/0/stats30d/views").asLong());
    }

    private int status(String url, User as) throws Exception {
        return mockMvc.perform(get(url).cookie(fx.session(as))).andReturn().getResponse().getStatus();
    }
}
