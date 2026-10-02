package com.cars.report;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.report.dto.ListingReportResponse;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Full coverage for {@link ListingReportService} against a live database — previously zero
 * automated backend tests existed for this module (docs/MASTER.md TODO-16). The "report a
 * listing" button is live on web and mobile; this must not regress silently.
 */
@SpringBootTest
class ListingReportServiceIntegrationTest {

    @Autowired private ListingReportService listingReportService;
    @Autowired private ListingReportRepository listingReportRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private CarService carService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM listing_reports WHERE reporter_id = ?", userId);
            jdbcTemplate.update(
                    "DELETE FROM listing_reports WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser() {
        User user = userRepository.save(User.builder()
                .email("reporttest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Report")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private CarResponse newCar(User seller) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Report Tester");
        request.setContactPhone("+994511234567");
        return carService.createCar(request, seller.getId());
    }

    @Test
    void report_validCar_persistsWithCarReasonAndReporterAndMessage() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        listingReportService.report(car.getId(), ListingReportReason.OTHER, "Bu elan saxtadır", reporter);

        List<ListingReport> all = listingReportRepository.findAll().stream()
                .filter(r -> r.getReporter().getId().equals(reporter.getId()))
                .toList();
        assertEquals(1, all.size());
        ListingReport saved = all.get(0);
        assertEquals(car.getId(), saved.getCar().getId());
        assertEquals(reporter.getId(), saved.getReporter().getId());
        assertEquals(ListingReportReason.OTHER, saved.getReason());
        assertEquals("Bu elan saxtadır", saved.getMessage());
    }

    @Test
    void report_cannedReasonWithNoMessage_persistsWithNullMessage() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        listingReportService.report(car.getId(), ListingReportReason.ALREADY_SOLD, null, reporter);

        ListingReport saved = listingReportRepository.findAll().stream()
                .filter(r -> r.getReporter().getId().equals(reporter.getId()))
                .findFirst().orElseThrow();
        assertEquals(ListingReportReason.ALREADY_SOLD, saved.getReason());
        assertEquals(null, saved.getMessage());
    }

    @Test
    void report_otherReasonWithBlankMessage_throwsMessageRequired() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        ApiException ex = assertThrows(ApiException.class,
                () -> listingReportService.report(car.getId(), ListingReportReason.OTHER, "   ", reporter));

        assertEquals(ErrorCode.LISTING_REPORT_MESSAGE_REQUIRED, ex.getErrorCode());
    }

    @Test
    void report_messageWithSurroundingWhitespace_isTrimmed() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        listingReportService.report(
                car.getId(), ListingReportReason.OTHER, "  Şəkillər başqa maşına aiddir  ", reporter);

        ListingReport saved = listingReportRepository.findAll().stream()
                .filter(r -> r.getReporter().getId().equals(reporter.getId()))
                .findFirst().orElseThrow();
        assertEquals("Şəkillər başqa maşına aiddir", saved.getMessage());
    }

    @Test
    void report_nonExistentCar_throwsNotFound() {
        User reporter = newUser();

        ApiException ex = assertThrows(ApiException.class,
                () -> listingReportService.report(-1L, ListingReportReason.SPAM, null, reporter));

        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void report_sameListingByDifferentReporters_bothPersisted() {
        User seller = newUser();
        User reporterA = newUser();
        User reporterB = newUser();
        CarResponse car = newCar(seller);

        listingReportService.report(car.getId(), ListingReportReason.MISLEADING_PRICE, null, reporterA);
        listingReportService.report(car.getId(), ListingReportReason.FRAUD, null, reporterB);

        long countForCar = listingReportRepository.findAll().stream()
                .filter(r -> r.getCar().getId().equals(car.getId()))
                .count();
        assertEquals(2, countForCar);
    }

    @Test
    void report_sameReporterSameListingTwice_secondCallThrowsConflict() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        listingReportService.report(car.getId(), ListingReportReason.SPAM, null, reporter);
        ApiException ex = assertThrows(ApiException.class,
                () -> listingReportService.report(car.getId(), ListingReportReason.FRAUD, null, reporter));

        assertEquals(ErrorCode.LISTING_ALREADY_REPORTED, ex.getErrorCode());
        long countForCar = listingReportRepository.findAll().stream()
                .filter(r -> r.getCar().getId().equals(car.getId()) && r.getReporter().getId().equals(reporter.getId()))
                .count();
        assertEquals(1, countForCar, "the rejected second attempt must not persist anything");
    }

    @Test
    void hasReported_reflectsWhetherThisReporterAlreadyReportedThisCar() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);

        assertFalse(listingReportService.hasReported(car.getId(), reporter.getId()));

        listingReportService.report(car.getId(), ListingReportReason.DUPLICATE_LISTING, null, reporter);

        assertTrue(listingReportService.hasReported(car.getId(), reporter.getId()));
    }

    // @Modifying repository calls need an active transaction to flush against — the rest of
    // this class calls the service layer instead (each method is @Transactional on its own),
    // but this test hits the repository directly, so it needs its own transaction here. Spring
    // rolls it back after the test, which is fine — nothing else depends on it committing.
    @Test
    @Transactional
    void deleteByReporterId_removesOnlyThatReportersReports() {
        User seller = newUser();
        User reporterA = newUser();
        User reporterB = newUser();
        CarResponse car = newCar(seller);
        listingReportService.report(car.getId(), ListingReportReason.OTHER, "Report A", reporterA);
        listingReportService.report(car.getId(), ListingReportReason.OTHER, "Report B", reporterB);

        listingReportRepository.deleteByReporterId(reporterA.getId());

        List<ListingReport> remaining = listingReportRepository.findAll().stream()
                .filter(r -> r.getCar().getId().equals(car.getId()))
                .toList();
        assertEquals(1, remaining.size());
        assertTrue(remaining.stream().allMatch(r -> r.getReporter().getId().equals(reporterB.getId())));
    }

    // ─── Admin review queue: listAll / count / dismiss ────────────────────

    @Test
    void listAll_includesNewlyCreatedReportWithCarAndReporterDetails() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);
        listingReportService.report(car.getId(), ListingReportReason.OTHER, "Admin queue test", reporter);

        Page<ListingReportResponse> page = listingReportService.listAll(PageRequest.of(0, 200));

        ListingReportResponse found = page.getContent().stream()
                .filter(r -> r.reporterId().equals(reporter.getId()))
                .findFirst().orElseThrow();
        assertEquals(car.getId(), found.carId());
        assertEquals("Toyota", found.carMake());
        assertEquals(ListingReportReason.OTHER, found.reason());
        assertEquals("Admin queue test", found.message());
        assertEquals(reporter.getEmail(), found.reporterEmail());
    }

    @Test
    void count_increasesByOneAfterANewReport() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);
        long before = listingReportService.count();

        listingReportService.report(car.getId(), ListingReportReason.OTHER, "Count test", reporter);

        assertEquals(before + 1, listingReportService.count());
    }

    @Test
    void dismiss_existingReport_removesItFromTheQueue() {
        User seller = newUser();
        User reporter = newUser();
        CarResponse car = newCar(seller);
        listingReportService.report(car.getId(), ListingReportReason.OTHER, "To be dismissed", reporter);
        Long reportId = listingReportRepository.findAll().stream()
                .filter(r -> r.getReporter().getId().equals(reporter.getId()))
                .findFirst().orElseThrow().getId();
        long before = listingReportService.count();

        listingReportService.dismiss(reportId);

        assertFalse(listingReportRepository.existsById(reportId));
        assertEquals(before - 1, listingReportService.count());
    }

    @Test
    void dismiss_nonExistentReport_throwsNotFound() {
        ApiException ex = assertThrows(ApiException.class, () -> listingReportService.dismiss(-1L));

        assertEquals(ErrorCode.LISTING_REPORT_NOT_FOUND, ex.getErrorCode());
    }
}
