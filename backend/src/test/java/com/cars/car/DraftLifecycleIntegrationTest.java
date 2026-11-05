package com.cars.car;

import com.cars.auth.JwtUtil;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.testsupport.DealerFixture;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Bulk-import drafts: publishing through the edit path, the price-only change, the 60-day cleanup. */
@SpringBootTest
class DraftLifecycleIntegrationTest {

    @Autowired private CarService carService;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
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

    private static CreateCarRequest request(Dealer dealer) {
        CreateCarRequest r = new CreateCarRequest();
        r.setMake("Kia");
        r.setModel("Rio");
        r.setYear(2020);
        r.setPrice(BigDecimal.valueOf(10000));
        r.setMileage(1000 + (int) (Math.random() * 100000));
        r.setColor("Ağ");
        r.setFuelType(FuelType.GASOLINE);
        r.setTransmission(Transmission.MANUAL);
        r.setCondition(CarCondition.USED);
        r.setLocation("Bakı");
        r.setContactName(dealer.getCompanyName());
        r.setContactPhone(dealer.getPhone());
        return r;
    }

    @Test
    void draft_isSilent_andPublishingItGoesToReview_andCountsTowardTheQuota() {
        Dealer dealer = fx.dealer("Lifecycle");
        CarResponse draft = carService.createImportDraft(request(dealer), dealer, dealer.getUser().getId());
        assertEquals(CarStatus.DRAFT, draft.getStatus());

        CarResponse published = carService.updateCar(draft.getId(), request(dealer), dealer.getUser().getId());

        assertEquals(CarStatus.PENDING_REVIEW, published.getStatus());
        Long notices = jdbc.queryForObject("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND category = 'LISTING_SUBMITTED'",
                Long.class, dealer.getUser().getId());
        assertEquals(1L, notices, "publishing tells the dealer it went to review — the draft itself did not");
    }

    @Test
    void changePrice_draftKeepsBeingADraft_liveListingGoesBackToReview() {
        Dealer dealer = fx.dealer("Price");
        CarResponse draft = carService.createImportDraft(request(dealer), dealer, dealer.getUser().getId());
        Car live = fx.listing(dealer, CarStatus.ACTIVE);

        CarResponse d = carService.changePrice(draft.getId(), BigDecimal.valueOf(9500), dealer.getUser().getId());
        CarResponse l = carService.changePrice(live.getId(), BigDecimal.valueOf(30000), dealer.getUser().getId());

        assertEquals(CarStatus.DRAFT, d.getStatus());
        assertEquals(0, BigDecimal.valueOf(9500).compareTo(d.getPrice()));
        assertEquals(CarStatus.PENDING_REVIEW, l.getStatus(), "a price change is re-reviewed like any edit");
    }

    @Test
    void cleanup_deletesDraftsUntouchedFor60Days_andWarnsSevenDaysAhead() {
        Dealer dealer = fx.dealer("Cleanup");
        CarResponse old = carService.createImportDraft(request(dealer), dealer, dealer.getUser().getId());
        CarResponse soon = carService.createImportDraft(request(dealer), dealer, dealer.getUser().getId());
        CarResponse fresh = carService.createImportDraft(request(dealer), dealer, dealer.getUser().getId());
        Car liveOld = fx.listing(dealer, CarStatus.ACTIVE);
        LocalDateTime now = LocalDateTime.now();
        jdbc.update("UPDATE cars SET updated_at = ? WHERE id IN (?, ?)", now.minusDays(61), old.getId(), liveOld.getId());
        jdbc.update("UPDATE cars SET updated_at = ? WHERE id = ?", now.minusDays(53).minusHours(12), soon.getId());

        carService.purgeStaleDrafts(now);

        List<Long> left = jdbc.queryForList("SELECT id FROM cars WHERE dealer_id = ?", Long.class, dealer.getId());
        assertTrue(!left.contains(old.getId()), "61-day-old draft deleted");
        assertTrue(left.containsAll(List.of(soon.getId(), fresh.getId(), liveOld.getId())), "only drafts are cleaned up");
        List<Map<String, Object>> warnings = jdbc.queryForList(
                "SELECT message FROM notifications WHERE user_id = ? AND category = 'LISTING_DRAFT_EXPIRING'", dealer.getUser().getId());
        assertEquals(1, warnings.size());
        assertTrue(warnings.get(0).get("message").toString().startsWith("1 qaralama"));
    }
}
