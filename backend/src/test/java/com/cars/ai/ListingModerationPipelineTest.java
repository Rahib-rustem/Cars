package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaType;
import com.cars.user.ListingTrust;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * Decision-application coverage for the moderation pipeline: what each stage's verdict
 * actually does to the listing row (status, rejectionReason, moderation* fields). The AI
 * clients are mocked — this tests OUR handling of their answers, not the providers.
 * Rule-checking, trust gate, notifications, and persistence run for real.
 */
@SpringBootTest(properties = "app.ai.moderation.enabled=true")
class ListingModerationPipelineTest {

    @Autowired private ListingModerationService moderationService;
    @Autowired private CarRepository carRepository;
    @Autowired private CarMediaRepository carMediaRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @MockitoBean private GeminiModerationClient geminiModerationClient;
    @MockitoBean private OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    @MockitoBean private OpenAiModerationClient openAiModerationClient;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update(
                    "DELETE FROM ai_moderation_events WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM ai_usage_log WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newSeller(ListingTrust trust) {
        User user = userRepository.save(User.builder()
                .email("modtest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Mod")
                .lastName("Tester")
                .phone("+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .listingTrust(trust)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Car newPendingListing(User seller, int photoCount) {
        Car car = carRepository.save(Car.builder()
                .make("Toyota")
                .model("Camry")
                .year(2018)
                .price(BigDecimal.valueOf(25000))
                .mileage(80000)
                .color("Ağ")
                .fuelType(FuelType.GASOLINE)
                .transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED)
                .location("Bakı")
                .contactPhone("+994551234567")
                .owner(seller)
                .status(CarStatus.PENDING_REVIEW)
                .isOfficial(false)
                .hasShowroom(false)
                .vinVerified(false)
                .availableByOrder(false)
                .creditAvailable(false)
                .barterPossible(false)
                .hasHit(false)
                .painted(false)
                .forParts(false)
                .build());
        for (int i = 0; i < photoCount; i++) {
            car.getMedia().add(carMediaRepository.save(CarMedia.builder()
                    .car(car)
                    .url("http://localhost:8080/media/files/" + seller.getId() + "/photos/p" + i + ".jpg")
                    .s3Key(seller.getId() + "/photos/p" + i + ".jpg")
                    .mediaType(MediaType.IMAGE)
                    .isPrimary(i == 0)
                    .displayOrder(i)
                    .build()));
        }
        return car;
    }

    private static PolicyModerationResult policyResult(ModerationDecision decision, String confidence) {
        return new PolicyModerationResult(
                decision, confidence == null ? null : new BigDecimal(confidence), "gemini_flash",
                decision == ModerationDecision.REJECT ? "Elan qaydalara uyğun deyil" : null,
                List.of(), "{}", 100, 50, BigDecimal.ZERO, 500, true);
    }

    private void givenSafetyClean() {
        when(openAiModerationClient.check(anyString()))
                .thenReturn(new OpenAiModerationClient.SafetyResult(false, null, 0, false));
    }

    // ─── Stage 1: hard rules (run even with AI off) ─────────────────────────

    @Test
    void photoLessListing_rejectedByRules_beforeAnyAiCall() {
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 0);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
        assertEquals("rules", result.getModerationProvider());
        assertNotNull(result.getRejectionReason());
    }

    // ─── Stage 3: policy decision application ───────────────────────────────

    @Test
    void aiReject_setsRejectedWithUserFacingReason() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REJECT, "0.95"));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
        assertEquals(ModerationDecision.REJECT.name(), result.getModerationDecision());
        assertNotNull(result.getRejectionReason());
    }

    @Test
    void aiApprove_untrustedSeller_staysPendingForAdmin() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.APPROVE.name(), result.getModerationDecision());
    }

    @Test
    void aiApprove_trustedSeller_autoPublishes() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.ACTIVE, result.getStatus());
        assertEquals(ModerationDecision.APPROVE.name(), result.getModerationDecision());
    }

    @Test
    void aiApprove_lowConfidence_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.40"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
    }

    @Test
    void aiApprove_missingConfidence_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, null));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
    }

    @Test
    void aiReview_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REVIEW, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void unverifiedVideo_neverAutoPublishesEvenWhenProviderApprovesTrustedSeller() {
        givenSafetyClean();
        PolicyModerationResult approvedButVideoBlind = new PolicyModerationResult(
                ModerationDecision.APPROVE, new BigDecimal("0.95"), "gemini_flash",
                null, List.of("VIDEO_UNVERIFIED"), "{}", 100, 50,
                BigDecimal.ZERO, 500, true);
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(approvedButVideoBlind);
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void textOnlyFallbackApprove_neverAutoPublishesTrustedSeller() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(PolicyModerationResult.unavailable("gemini_flash", "quota"));
        PolicyModerationResult textOnlyApprove = new PolicyModerationResult(
                ModerationDecision.APPROVE, new BigDecimal("0.99"), "fallback_gpt",
                null, List.of(), "{}", 100, 50, BigDecimal.ZERO, 500, true);
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(textOnlyApprove);
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void aiReject_rejectsTrustedSellerToo() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REJECT, "0.95"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
        assertEquals(ModerationDecision.REJECT.name(), result.getModerationDecision());
    }

    @Test
    void bothAiProvidersDown_staysPendingNeverAutoDecides() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(PolicyModerationResult.unavailable("gemini_flash", "down"));
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(PolicyModerationResult.unavailable("fallback_gpt", "down"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.FAILED.name(), result.getModerationDecision());
    }

    // ─── Stage 2: safety flag ───────────────────────────────────────────────

    @Test
    void safetyFlaggedText_rejectedWithoutPolicyCall() {
        when(openAiModerationClient.check(anyString()))
                .thenReturn(new OpenAiModerationClient.SafetyResult(true, "{}", 10, true));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
    }
}
