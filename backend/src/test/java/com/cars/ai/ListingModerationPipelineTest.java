package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.PriceCurrency;
import com.cars.car.Transmission;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaType;
import com.cars.media.MediaService;
import com.cars.notification.NotificationService;
import com.cars.user.ListingTrust;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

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

    @MockitoBean private OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    @MockitoBean private GeminiModerationClient geminiModerationClient;
    @MockitoBean private OpenAiModerationClient openAiModerationClient;
    @MockitoBean private MediaService mediaService;
    @MockitoBean private PriceOutlierService priceOutlierService;
    @MockitoSpyBean private AiUsageService aiUsageService;
    @MockitoSpyBean private NotificationService notificationService;
    @Autowired private ObjectMapper objectMapper;

    private final List<Long> createdUserIds = new ArrayList<>();

    @BeforeEach
    void noPriceAnomalyByDefault() {
        when(priceOutlierService.assess(any(Car.class)))
                .thenReturn(PriceOutlierService.PriceOutlierAssessment.notAvailable());
    }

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
                decision, confidence == null ? null : new BigDecimal(confidence), "gpt_vision",
                decision == ModerationDecision.REJECT ? "Elan qaydalara uyğun deyil" : null,
                List.of(), "{}", 100, 50, BigDecimal.ZERO, 500, true);
    }

    private void givenSafetyClean() {
        when(openAiModerationClient.check(anyString(), any()))
                .thenReturn(new OpenAiModerationClient.SafetyResult(false, null, 0, false));
        when(mediaService.watermarkApprovedListing(any(Car.class))).thenReturn(true);
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(PolicyModerationResult.unavailable("gemini_flash", "test fallback"));
    }

    private static PolicyModerationResult geminiResult(ModerationDecision decision,
                                                        String confidence,
                                                        List<String> codes) {
        return new PolicyModerationResult(decision, new BigDecimal(confidence), "gemini_flash",
                decision == ModerationDecision.REJECT ? "Uyğunsuzluq aşkarlandı" : null,
                codes, "{}", 100, 30, new BigDecimal("0.0015"), 300, true);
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
    void cleanHighConfidenceGeminiApproval_publishesTrustedWithoutGpt() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(geminiResult(ModerationDecision.APPROVE, "0.95", List.of()));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.ACTIVE, result.getStatus());
        assertEquals("gemini_flash", result.getModerationProvider());
        verify(openAiPolicyFallbackClient, never()).moderate(any(Car.class));
    }

    @Test
    void geminiRejection_isVerifiedByGpt() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(geminiResult(ModerationDecision.REJECT, "0.99", List.of("MIN_IMAGES")));
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        verify(openAiPolicyFallbackClient).moderate(any(Car.class));
        // Gemini and GPT reaching opposite verdicts on the same photos is genuine
        // disagreement — never auto-publish on GPT's override alone, an admin decides.
        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void lowConfidenceGeminiApproval_isVerifiedByGpt() {
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class)))
                .thenReturn(geminiResult(ModerationDecision.APPROVE, "0.94", List.of()));
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.ACTIVE, result.getStatus());
        verify(openAiPolicyFallbackClient).moderate(any(Car.class));
    }

    @Test
    void aiReject_setsRejectedWithUserFacingReason() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REJECT, "0.95"));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
        assertEquals(ModerationDecision.REJECT.name(), result.getModerationDecision());
        assertNotNull(result.getRejectionReason());
    }

    @Test
    void disputedVisualReject_neverAutoRejectsEvenWhenModelClaimsFullConfidence() {
        givenSafetyClean();
        PolicyModerationResult disputed = new PolicyModerationResult(
                ModerationDecision.REJECT, BigDecimal.ONE, "gpt_vision",
                "Şəkillər uyğun deyil", List.of("BRAND_MISMATCH"), "{}",
                100, 50, BigDecimal.ZERO, 500, true);
        when(openAiPolicyFallbackClient.moderate(any(Car.class))).thenReturn(disputed);
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void verifiedBrandMismatch_alsoNeverAutoRejects() {
        // The brand-verifier's own "VISUAL_EVIDENCE_VERIFIED" claim is still self-reported
        // model confidence, not ground truth — a real-photo regression test reproduced a
        // "verified" 0.95 false mismatch on a genuinely correct listing (see
        // RealPhotoModerationManualTest). This must route to admin review the same as an
        // unverified dispute, never straight to REJECTED.
        givenSafetyClean();
        PolicyModerationResult verified = new PolicyModerationResult(
                ModerationDecision.REJECT, new BigDecimal("0.95"), "gpt_vision_brand_verified",
                "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir.",
                List.of("BRAND_MISMATCH", "VISUAL_EVIDENCE_VERIFIED"), "{}",
                100, 50, BigDecimal.ZERO, 500, true);
        when(openAiPolicyFallbackClient.moderate(any(Car.class))).thenReturn(verified);
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void aiApprove_untrustedSeller_staysPendingForAdmin() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.APPROVE.name(), result.getModerationDecision());
    }

    @Test
    void aiApprove_trustedSeller_autoPublishes() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.ACTIVE, result.getStatus());
        assertEquals(ModerationDecision.APPROVE.name(), result.getModerationDecision());
    }

    @Test
    void aiApprove_trustedSeller_watermarkFailureBlocksPublication() {
        givenSafetyClean();
        when(mediaService.watermarkApprovedListing(any(Car.class))).thenReturn(false);
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.90"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.FAILED.name(), result.getModerationDecision());
        assertEquals("watermark", result.getModerationProvider());
    }

    @Test
    void aiApprove_lowConfidence_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.40"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
    }

    @Test
    void aiApprove_missingConfidence_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, null));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
    }

    @Test
    void aiReview_neverAutoPublishesEvenForTrusted() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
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
                ModerationDecision.APPROVE, new BigDecimal("0.95"), "gpt_vision",
                null, List.of("VIDEO_UNVERIFIED"), "{}", 100, 50,
                BigDecimal.ZERO, 500, true);
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(approvedButVideoBlind);
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void aiReject_rejectsTrustedSellerToo() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REJECT, "0.95"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
        assertEquals(ModerationDecision.REJECT.name(), result.getModerationDecision());
    }

    @Test
    void aiReject_lowConfidence_staysPendingForHumanReview() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.REJECT, "0.20"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.REVIEW.name(), result.getModerationDecision());
    }

    @Test
    void gptProviderDown_staysPendingNeverAutoDecides() {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(PolicyModerationResult.unavailable("gpt_vision", "down"));
        Car car = newPendingListing(newSeller(ListingTrust.TRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals(ModerationDecision.FAILED.name(), result.getModerationDecision());
    }

    // ─── Stage 2: safety flag ───────────────────────────────────────────────

    @Test
    void safetyFlaggedText_rejectedWithoutPolicyCall() {
        when(openAiModerationClient.check(anyString(), any()))
                .thenReturn(new OpenAiModerationClient.SafetyResult(true, "{}", 10, true));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.REJECTED, result.getStatus());
    }

    @Test
    void lateVisionRejectDoesNotOverwriteAdminApprove() {
        givenSafetyClean();
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);
        when(openAiPolicyFallbackClient.moderate(any(Car.class))).thenAnswer(invocation -> {
            jdbcTemplate.update(
                    "UPDATE cars SET status = 'ACTIVE', rejection_reason = NULL WHERE id = ?",
                    car.getId());
            return policyResult(ModerationDecision.REJECT, "0.99");
        });

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.ACTIVE, result.getStatus());
        assertEquals(CarStatus.ACTIVE, carRepository.findById(car.getId()).orElseThrow().getStatus());
    }

    // ─── Notes written into jsonb columns (REAL-AI-004, 2026-11-26) ─────────

    /** Reads a committed jsonb column back through PostgreSQL itself, not the entity copy. */
    private JsonNode committedJson(String sql, Long carId) throws Exception {
        String json = jdbcTemplate.queryForObject(sql, String.class, carId);
        assertNotNull(json, "jsonb column was left empty: " + sql);
        return objectMapper.readTree(json);
    }

    @Test
    void priceOutlier_commitsAsValidJson_andAdminsAreNotified() throws Exception {
        givenSafetyClean();
        when(priceOutlierService.assess(any(Car.class))).thenReturn(
                new PriceOutlierService.PriceOutlierAssessment(true, true, 12,
                        BigDecimal.valueOf(38000), BigDecimal.valueOf(19000), BigDecimal.valueOf(76000),
                        PriceCurrency.AZN, false));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        // Before the fix PostgreSQL refused the plain-text note and this call threw on commit.
        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        Car stored = carRepository.findById(car.getId()).orElseThrow();
        assertEquals("price_outlier", stored.getModerationProvider());
        assertEquals("REVIEW", stored.getModerationDecision());
        assertNotNull(stored.getModerationCheckedAt());

        JsonNode onCar = committedJson("SELECT moderation_raw_json::text FROM cars WHERE id = ?", car.getId());
        assertEquals("PRICE_OUTLIER", onCar.get("kind").asText());
        assertEquals(0, new BigDecimal("25000").compareTo(onCar.get("price").decimalValue()));
        assertEquals(19000, onCar.get("lowerBound").asInt());
        assertEquals(76000, onCar.get("upperBound").asInt());
        assertEquals(12, onCar.get("comparables").asInt());
        assertEquals("AZN", onCar.get("currency").asText());

        JsonNode onEvent = committedJson(
                "SELECT raw_json::text FROM ai_moderation_events WHERE car_id = ? AND provider = 'price_outlier'"
                        + " AND stage = 'RULES'", car.getId());
        assertEquals("PRICE_OUTLIER", onEvent.get("kind").asText());

        verify(notificationService).listingSubmittedForReview(argThat(c -> car.getId().equals(c.getId())));
        // never reached the paid cascade
        verify(geminiModerationClient, never()).moderate(any(Car.class));
    }

    @Test
    void budgetHardCap_commitsAsValidJson_andWaitsForAdmin() throws Exception {
        givenSafetyClean();
        doReturn(BigDecimal.valueOf(1_000_000)).when(aiUsageService).monthToDateSpend();
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        assertEquals("budget_hard_cap", carRepository.findById(car.getId()).orElseThrow().getModerationProvider());
        JsonNode onCar = committedJson("SELECT moderation_raw_json::text FROM cars WHERE id = ?", car.getId());
        assertEquals("BUDGET_HARD_CAP", onCar.get("kind").asText());
        assertTrue(onCar.get("monthToDateUsd").asDouble() >= onCar.get("hardCapUsd").asDouble());
        verify(notificationService).listingSubmittedForReview(argThat(c -> car.getId().equals(c.getId())));
        verify(openAiPolicyFallbackClient, never()).moderate(any(Car.class));
    }

    @Test
    void nonJsonProviderPayload_isStoredWrapped_notFatal() throws Exception {
        givenSafetyClean();
        when(openAiPolicyFallbackClient.moderate(any(Car.class))).thenReturn(new PolicyModerationResult(
                ModerationDecision.APPROVE, new BigDecimal("0.95"), "gpt_vision", null,
                List.of(), "upstream said: not json", 100, 50, BigDecimal.ZERO, 500, true));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        JsonNode onCar = committedJson("SELECT moderation_raw_json::text FROM cars WHERE id = ?", car.getId());
        assertEquals("upstream said: not json", onCar.get("text").asText());
    }

    // ─── Transaction resilience (2026-11-26) ────────────────────────────────

    @Test
    void failedAuditRow_doesNotAbortTheModeration() {
        // ai_moderation_events.cost_usd is DECIMAL(10,6): 12345 overflows the audit row only.
        // Before the fix that insert ran in the moderation transaction — PostgreSQL then refused
        // every later statement and the decision was lost, although logEvent "caught" the error.
        givenSafetyClean();
        when(geminiModerationClient.moderate(any(Car.class))).thenReturn(new PolicyModerationResult(
                ModerationDecision.FAILED, null, "gemini_flash", "outage", List.of("PROVIDER_UNAVAILABLE"),
                null, 0, 0, new BigDecimal("12345"), 0, false));
        when(openAiPolicyFallbackClient.moderate(any(Car.class)))
                .thenReturn(policyResult(ModerationDecision.APPROVE, "0.95"));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        Car result = moderationService.moderateAfterSubmit(car);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus());
        Car stored = carRepository.findById(car.getId()).orElseThrow();
        assertEquals("gpt_vision", stored.getModerationProvider());
        assertEquals("APPROVE", stored.getModerationDecision());
        assertNotNull(stored.getModerationCheckedAt());
        // the rest of the audit trail is still written
        Integer events = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM ai_moderation_events WHERE car_id = ? AND provider = 'gpt_vision'",
                Integer.class, car.getId());
        assertTrue(events != null && events > 0);
    }

    @Test
    void asyncModeration_failingOnCommit_stillReachesTheAdminQueue() throws Exception {
        // moderation_provider is VARCHAR(40): a 50-character provider fails the listing's own
        // update at commit. Before the fix the fallback shared that transaction — the listing kept
        // no decision and no admin was told. Now a fresh transaction records the failure.
        givenSafetyClean();
        String tooLong = "p".repeat(50);
        when(openAiPolicyFallbackClient.moderate(any(Car.class))).thenReturn(new PolicyModerationResult(
                ModerationDecision.APPROVE, new BigDecimal("0.95"), tooLong, null,
                List.of(), "{}", 100, 50, BigDecimal.ZERO, 500, true));
        Car car = newPendingListing(newSeller(ListingTrust.UNTRUSTED), 3);

        moderationService.moderateAfterSubmitAsync(car.getId());

        Car stored = null;
        for (int i = 0; i < 100; i++) {
            stored = carRepository.findById(car.getId()).orElseThrow();
            if (stored.getModerationCheckedAt() != null) break;
            Thread.sleep(100);
        }
        assertNotNull(stored.getModerationCheckedAt(), "the failure was never recorded — listing left undecided");
        assertEquals(CarStatus.PENDING_REVIEW, stored.getStatus());
        assertEquals("async_error", stored.getModerationProvider());
        assertEquals("FAILED", stored.getModerationDecision());
        // only the fallback sends this one (provider async_error = check incomplete); the rolled-back
        // first attempt never reaches it for an untrusted seller's APPROVE
        verify(notificationService).listingNeedsManualReview(argThat(c -> car.getId().equals(c.getId())));
    }
}
