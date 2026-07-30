package com.cars.admin;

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
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
    void approve_setsActiveAndLogsAdminDecision() {
        Car car = newPendingListing(newSeller());

        var response = adminService.approveCar(car.getId());

        assertEquals(CarStatus.ACTIVE, response.getStatus());
        assertNull(carRepository.findById(car.getId()).orElseThrow().getRejectionReason());

        var events = aiModerationEventRepository.findByCarIdOrderByCreatedAtDesc(car.getId(), org.springframework.data.domain.Pageable.unpaged()).getContent();
        assertTrue(events.stream().anyMatch(e ->
                e.getStage() == ModerationStage.ADMIN && e.getDecision() == ModerationDecision.APPROVE));
    }

    @Test
    void reject_setsRejectedWithReason_andLogsAdminDecision() {
        Car car = newPendingListing(newSeller());

        var response = adminService.rejectCar(car.getId(), "Şəkillər aydın deyil");

        assertEquals(CarStatus.REJECTED, response.getStatus());
        assertEquals("Şəkillər aydın deyil", carRepository.findById(car.getId()).orElseThrow().getRejectionReason());

        var events = aiModerationEventRepository.findByCarIdOrderByCreatedAtDesc(car.getId(), org.springframework.data.domain.Pageable.unpaged()).getContent();
        assertTrue(events.stream().anyMatch(e ->
                e.getStage() == ModerationStage.ADMIN && e.getDecision() == ModerationDecision.REJECT));
    }

    @Test
    void approve_afterRejection_clearsThePriorRejectionReason() {
        Car car = newPendingListing(newSeller());
        adminService.rejectCar(car.getId(), "Qiymət səhvdir");

        var response = adminService.approveCar(car.getId());

        assertEquals(CarStatus.ACTIVE, response.getStatus());
        assertNull(response.getRejectionReason());
    }

    @Test
    void archive_setsArchivedStatus() {
        Car car = newPendingListing(newSeller());
        adminService.approveCar(car.getId());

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
        ApiException ex = assertThrows(ApiException.class, () -> adminService.approveCar(-1L));
        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());
    }
}
