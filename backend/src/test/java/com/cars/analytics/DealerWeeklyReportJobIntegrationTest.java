package com.cars.analytics;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.notification.NotificationCategory;
import com.cars.notification.NotificationPreferenceService;
import com.cars.notification.NotificationService;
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

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

/** Task 1.4 — the Monday report and the switch that turns it off (real PostgreSQL). */
@SpringBootTest
@AutoConfigureMockMvc
class DealerWeeklyReportJobIntegrationTest {

    /** A Monday. */
    private static final LocalDate WEEK = LocalDate.of(2026, 10, 26);

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private ListingStatsService stats;
    @Autowired private NotificationService notifications;
    @Autowired private NotificationPreferenceService preferences;

    private DealerFixture fx;

    @BeforeEach
    void setUp() {
        fx = new DealerFixture(userRepository, dealerRepository, carRepository, jdbc, jwtUtil);
    }

    @AfterEach
    void tearDown() {
        fx.cleanUp();
    }

    private DealerWeeklyReportJob job() {
        return new DealerWeeklyReportJob(jdbc, stats, notifications, preferences, true, Clock.systemUTC());
    }

    private Car activeListingWithViews(Dealer dealer, LocalDate day, int views, int reveals) {
        Car car = fx.listing(dealer, CarStatus.ACTIVE);
        jdbc.update("INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES (?, ?, ?, ?)",
                car.getId(), day, views, reveals);
        return car;
    }

    private List<Map<String, Object>> reports(User user) {
        return jdbc.queryForList("SELECT title, message, link FROM notifications WHERE user_id = ? AND category = 'WEEKLY_REPORT'",
                user.getId());
    }

    @Test
    void sendsLastWeeksNumbers_onceEvenIfRunTwice() {
        Dealer dealer = fx.dealer("Weekly");
        activeListingWithViews(dealer, WEEK.plusDays(2), 120, 9);
        activeListingWithViews(dealer, WEEK.plusDays(7), 999, 999); // next week — not counted

        job().runForWeek(WEEK);
        job().runForWeek(WEEK);

        List<Map<String, Object>> sent = reports(dealer.getUser());
        assertEquals(1, sent.size(), "one report per dealer per week");
        assertEquals("Keçən həftə elanlarınız 120 baxış, 9 telefon açılışı və 0 sorğu topladı.", sent.get(0).get("message"));
        assertEquals("/dashboard", sent.get(0).get("link"));
    }

    @Test
    void noActivity_switchedOff_orDisabled_meansNoReport() {
        Dealer quiet = fx.dealer("Quiet");
        fx.listing(quiet, CarStatus.ACTIVE);
        Dealer off = fx.dealer("Off");
        activeListingWithViews(off, WEEK, 5, 0);
        preferences.set(off.getUser(), NotificationCategory.WEEKLY_REPORT, false);
        Dealer banned = fx.dealer("Banned");
        activeListingWithViews(banned, WEEK, 5, 0);
        jdbc.update("UPDATE users SET disabled = TRUE WHERE id = ?", banned.getUser().getId());

        job().runForWeek(WEEK);

        assertTrue(reports(quiet.getUser()).isEmpty());
        assertTrue(reports(off.getUser()).isEmpty());
        assertTrue(reports(banned.getUser()).isEmpty());
    }

    @Test
    void oneDealerFailing_doesNotStopTheOthers_andIsRetriedNextRun() {
        Dealer first = fx.dealer("First");
        activeListingWithViews(first, WEEK, 3, 0);
        Dealer second = fx.dealer("Second");
        activeListingWithViews(second, WEEK, 4, 0);
        NotificationService flaky = mock(NotificationService.class);
        doThrow(new IllegalStateException("push gateway down"))
                .when(flaky).weeklyDealerReport(eq(first.getUser().getId()), anyLong(), anyLong(), anyLong());

        new DealerWeeklyReportJob(jdbc, stats, flaky, preferences, true, Clock.systemUTC()).runForWeek(WEEK);
        Integer firstClaimed = jdbc.queryForObject("SELECT COUNT(*) FROM dealer_weekly_reports WHERE dealer_id = ?", Integer.class, first.getId());
        Integer secondClaimed = jdbc.queryForObject("SELECT COUNT(*) FROM dealer_weekly_reports WHERE dealer_id = ?", Integer.class, second.getId());
        assertEquals(0, firstClaimed, "a failed send releases its week so a later run retries it");
        assertEquals(1, secondClaimed);

        job().runForWeek(WEEK);
        assertEquals(1, reports(first.getUser()).size());
    }

    @Test
    void run_isOffUnlessEnabled_andPicksLastMondayInBaku() {
        Dealer dealer = fx.dealer("Clock");
        activeListingWithViews(dealer, WEEK.plusDays(3), 2, 0);
        // Monday 2026-11-02 05:30 UTC = 09:30 Baku → "last week" starts 2026-10-26.
        Clock monday = Clock.fixed(Instant.parse("2026-11-02T05:30:00Z"), AnalyticsDays.BAKU);

        new DealerWeeklyReportJob(jdbc, stats, notifications, preferences, false, monday).run();
        assertTrue(reports(dealer.getUser()).isEmpty(), "disabled job sends nothing");

        new DealerWeeklyReportJob(jdbc, stats, notifications, preferences, true, monday).run();
        assertEquals(1, reports(dealer.getUser()).size());
    }

    // ─── preference endpoints ───────────────────────────────────────────────

    @Test
    void preferences_dealerSeesAndSwitchesTheWeeklyReport_buyerHasNone() throws Exception {
        Dealer dealer = fx.dealer("Prefs");
        User buyer = fx.user(Role.BUYER, "prefbuyer");

        JsonNode list = objectMapper.readTree(mockMvc.perform(get("/api/notifications/preferences")
                .cookie(fx.session(dealer.getUser()))).andReturn().getResponse().getContentAsString());
        assertEquals(1, list.size());
        assertEquals("WEEKLY_REPORT", list.get(0).get("category").asText());
        assertTrue(list.get(0).get("enabled").asBoolean(), "on by default");

        int ok = mockMvc.perform(put("/api/notifications/preferences/WEEKLY_REPORT").with(csrf())
                .cookie(fx.session(dealer.getUser())).contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":false}")).andReturn().getResponse().getStatus();
        assertEquals(200, ok);
        assertFalse(preferences.isEnabled(dealer.getUser().getId(), NotificationCategory.WEEKLY_REPORT));

        JsonNode buyerList = objectMapper.readTree(mockMvc.perform(get("/api/notifications/preferences")
                .cookie(fx.session(buyer))).andReturn().getResponse().getContentAsString());
        assertEquals(0, buyerList.size());
        int refused = mockMvc.perform(put("/api/notifications/preferences/WEEKLY_REPORT").with(csrf())
                .cookie(fx.session(buyer)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":false}")).andReturn().getResponse().getStatus();
        assertEquals(400, refused);
        int notSwitchable = mockMvc.perform(put("/api/notifications/preferences/CAR_REJECTED").with(csrf())
                .cookie(fx.session(dealer.getUser())).contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":false}")).andReturn().getResponse().getStatus();
        assertEquals(400, notSwitchable, "a rejected listing is never silenced");
    }

    @Test
    void preferences_mobileBearer() throws Exception {
        Dealer dealer = fx.dealer("MobPrefs");
        String bearer = fx.bearer(dealer.getUser());
        int status = mockMvc.perform(put("/api/mobile/v1/notifications/preferences/WEEKLY_REPORT")
                .header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                .content("{\"enabled\":false}")).andReturn().getResponse().getStatus();
        assertEquals(200, status);
        assertFalse(preferences.isEnabled(dealer.getUser().getId(), NotificationCategory.WEEKLY_REPORT));
    }
}
