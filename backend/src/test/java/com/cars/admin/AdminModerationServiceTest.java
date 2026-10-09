package com.cars.admin;

import com.cars.ai.AiModerationEvent;
import com.cars.ai.AiModerationEventRepository;
import com.cars.ai.ModerationDecision;
import com.cars.ai.ModerationStage;
import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Coverage for the admin manual moderation queue (approve/reject/archive/delete) — the human
 * decision path a listing takes when it's sitting in PENDING_REVIEW, independent of what the
 * AI pipeline decided. Zero coverage existed before this: neither the status transitions nor
 * the audit trail (ai_moderation_events, stage=ADMIN) were pinned down anywhere.
 */
@SpringBootTest
class AdminModerationServiceTest {

    @Autowired private AdminService adminService;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private AiModerationEventRepository aiModerationEventRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @Value("${app.listing.abuse.max-strikes:5}")
    private int maxStrikes;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM ai_moderation_events WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newSeller() {
        User user = userRepository.save(User.builder()
                .email("modqueue-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Mod")
                .lastName("Queue")
                .phone("+99456" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private User newAdmin() {
        User user = userRepository.save(User.builder()
                .email("modqueue-admin-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Mod")
                .lastName("Admin")
                .phone("+99456" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.ADMIN)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Car newPendingListing(User seller) {
        return carRepository.save(Car.builder()
                .make("Toyota").model("Camry").year(2018)
                .price(BigDecimal.valueOf(25000)).mileage(80000).color("Ağ")
                .fuelType(FuelType.GASOLINE).transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED).location("Bakı")
                .contactPhone("+994551234567")
                .owner(seller)
                .status(CarStatus.PENDING_REVIEW)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
    }

    @Test
    void approve_setsActiveAndLogsAdminDecision_withTheApprovingAdminAttributed() {
        Car car = newPendingListing(newSeller());
        User admin = newAdmin();

        var response = adminService.approveCar(car.getId(), admin.getId());

        assertEquals(CarStatus.ACTIVE, response.getStatus());
        assertNull(carRepository.findById(car.getId()).orElseThrow().getRejectionReason());

        var events = aiModerationEventRepository.findByCarIdOrderByCreatedAtDesc(car.getId(), org.springframework.data.domain.Pageable.unpaged()).getContent();
        assertTrue(events.stream().anyMatch(e ->
                e.getStage() == ModerationStage.ADMIN && e.getDecision() == ModerationDecision.APPROVE
                        && admin.getId().equals(e.getAdminUserId())),
                "the ADMIN-stage event must record which admin approved it, not just that one did");
    }

    @Test
    void reject_setsRejectedWithReason_andLogsAdminDecision_withTheRejectingAdminAttributed() {
        Car car = newPendingListing(newSeller());
        User admin = newAdmin();

        var response = adminService.rejectCar(car.getId(), "Şəkillər aydın deyil", admin.getId());

        assertEquals(CarStatus.REJECTED, response.getStatus());
        assertEquals("Şəkillər aydın deyil", carRepository.findById(car.getId()).orElseThrow().getRejectionReason());

        var events = aiModerationEventRepository.findByCarIdOrderByCreatedAtDesc(car.getId(), org.springframework.data.domain.Pageable.unpaged()).getContent();
        assertTrue(events.stream().anyMatch(e ->
                e.getStage() == ModerationStage.ADMIN && e.getDecision() == ModerationDecision.REJECT
                        && admin.getId().equals(e.getAdminUserId())),
                "the ADMIN-stage event must record which admin rejected it, not just that one did");
    }

    @Test
    void approve_afterRejection_clearsThePriorRejectionReason() {
        Car car = newPendingListing(newSeller());
        User admin = newAdmin();
        adminService.rejectCar(car.getId(), "Qiymət səhvdir", admin.getId());

        var response = adminService.approveCar(car.getId(), admin.getId());

        assertEquals(CarStatus.ACTIVE, response.getStatus());
        assertNull(response.getRejectionReason());
    }

    @Test
    @Transactional
    void getModerationQueue_filtersByStatus_soRejectedListingsAreFindable() {
        User seller = newSeller();
        Car pending = newPendingListing(seller);
        Car rejected = newPendingListing(seller);
        adminService.rejectCar(rejected.getId(), "Marka/model uyğun gəlmir", newAdmin().getId());

        var pendingPage = adminService.getModerationQueue(CarStatus.PENDING_REVIEW, null, PageRequest.of(0, 20));
        assertTrue(pendingPage.getContent().stream().anyMatch(c -> c.getId().equals(pending.getId())));
        assertFalse(pendingPage.getContent().stream().anyMatch(c -> c.getId().equals(rejected.getId())),
                "a rejected listing must not still show up under the pending filter");

        var rejectedPage = adminService.getModerationQueue(CarStatus.REJECTED, null, PageRequest.of(0, 20));
        assertTrue(rejectedPage.getContent().stream().anyMatch(c -> c.getId().equals(rejected.getId())),
                "switching the filter to REJECTED must surface the listing that previously had nowhere to be seen");
        assertFalse(rejectedPage.getContent().stream().anyMatch(c -> c.getId().equals(pending.getId())));
    }

    @Test
    @Transactional
    void getModerationQueue_defaultsToPendingReview_whenNoStatusRequested() {
        Car pending = newPendingListing(newSeller());

        var page = adminService.getModerationQueue(null, null, PageRequest.of(0, 20));

        assertTrue(page.getContent().stream().anyMatch(c -> c.getId().equals(pending.getId())));
    }

    @Test
    void archive_setsArchivedStatus() {
        Car car = newPendingListing(newSeller());
        adminService.approveCar(car.getId(), newAdmin().getId());

        var response = adminService.archiveCar(car.getId());

        assertEquals(CarStatus.ARCHIVED, response.getStatus());
    }

    @Test
    void deleteCar_removesTheListing() {
        Car car = newPendingListing(newSeller());
        Long carId = car.getId();

        adminService.deleteCar(carId);

        assertTrue(carRepository.findById(carId).isEmpty());
    }

    @Test
    void moderationAction_onMissingCar_notFound() {
        ApiException ex = assertThrows(ApiException.class, () -> adminService.approveCar(-1L, newAdmin().getId()));
        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());
    }

    /** Seeds an AI-stage event (not ADMIN) with the given reason codes, as the async AI
     * moderation pass would have logged before routing the listing to the admin queue. */
    private void seedAiSuggestedCodes(Car car, User seller, String... codes) {
        String json = "[" + String.join(",", java.util.Arrays.stream(codes).map(c -> "\"" + c + "\"").toArray(String[]::new)) + "]";
        aiModerationEventRepository.save(AiModerationEvent.builder()
                .carId(car.getId())
                .userId(seller.getId())
                .stage(ModerationStage.SAFETY)
                .decision(ModerationDecision.REJECT)
                .provider("test-ai")
                .reasonCodes(json)
                .build());
    }

    @Test
    void reject_withoutAnyAiSuggestedAbuseCode_neverAccumulatesAStrike() {
        // Admin rejecting for an ordinary reason (price, missing info, etc.) — no AI event at
        // all — must never move the seller toward auto-disable, no matter how many times.
        User seller = newSeller();
        Long adminId = newAdmin().getId();
        for (int i = 0; i < maxStrikes + 2; i++) {
            adminService.rejectCar(newPendingListing(seller).getId(), "Qiymət qeyri-realdır", adminId);
        }
        assertTrue(userRepository.findById(seller.getId()).orElseThrow().isEnabled());
    }

    @Test
    void reject_aiAutoRejectAlone_neverDisablesTheAccount() {
        // The AI pipeline's own automatic reject (ListingModerationService#reject) no longer
        // calls the abuse guard directly — only a human admin's reject does. Seeding AI events
        // with abuse-worthy codes but never having an admin act on them must leave the account
        // untouched, however many the AI logs.
        User seller = newSeller();
        for (int i = 0; i < maxStrikes + 2; i++) {
            seedAiSuggestedCodes(newPendingListing(seller), seller, "SCAM");
        }
        assertTrue(userRepository.findById(seller.getId()).orElseThrow().isEnabled());
    }

    @Test
    @Transactional
    void reject_adminConfirmingAiAbuseCode_accumulatesStrikes_andDisablesAfterMaxStrikes() {
        User seller = newSeller();
        Long adminId = newAdmin().getId();
        for (int i = 0; i < maxStrikes - 1; i++) {
            Car car = newPendingListing(seller);
            seedAiSuggestedCodes(car, seller, "SCAM");
            adminService.rejectCar(car.getId(), "Skam elandır", adminId);
            assertTrue(userRepository.findById(seller.getId()).orElseThrow().isEnabled(),
                    "must stay enabled before reaching max-strikes (attempt " + (i + 1) + ")");
        }

        Car finalCar = newPendingListing(seller);
        seedAiSuggestedCodes(finalCar, seller, "SCAM");
        adminService.rejectCar(finalCar.getId(), "Skam elandır", adminId);

        User disabled = userRepository.findById(seller.getId()).orElseThrow();
        assertFalse(disabled.isEnabled());
        assertTrue(Boolean.TRUE.equals(disabled.getDisabled()));
    }

    @Test
    @Transactional
    void toggleUserEnabled_reenable_alsoClearsTheDisabledFlag() {
        // Regression: re-enabling used to only flip `enabled`, leaving `disabled=true` in
        // place — ListingAbuseGuard#assertCanCreate checks both, so an admin "reinstated" user
        // stayed silently blocked from creating listings despite the admin UI showing them as
        // active again.
        User seller = newSeller();
        User admin = newAdmin();
        for (int i = 0; i < maxStrikes; i++) {
            Car car = newPendingListing(seller);
            seedAiSuggestedCodes(car, seller, "NSFW");
            adminService.rejectCar(car.getId(), "Uyğunsuz məzmun", admin.getId());
        }
        assertFalse(userRepository.findById(seller.getId()).orElseThrow().isEnabled());

        adminService.toggleUserEnabled(seller.getId(), true, admin.getId());

        User reenabled = userRepository.findById(seller.getId()).orElseThrow();
        assertTrue(reenabled.isEnabled());
        assertFalse(Boolean.TRUE.equals(reenabled.getDisabled()));
    }
}
