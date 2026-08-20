package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.content.FrontendRevalidateService;
import com.cars.notification.NotificationService;
import com.cars.user.ListingTrust;
import com.cars.user.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ListingModerationService {

    private final CarRepository carRepository;
    private final AiModerationEventRepository eventRepository;
    private final ListingRuleChecker ruleChecker;
    private final PriceOutlierService priceOutlierService;
    private final OpenAiModerationClient openAiModerationClient;
    private final GeminiModerationClient geminiModerationClient;
    private final OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    private final AiSettingsService aiSettingsService;
    private final AiUsageService aiUsageService;
    private final NotificationService notificationService;
    private final FrontendRevalidateService frontendRevalidateService;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.moderation.enabled:true}")
    private boolean moderationEnabledProp;

    /**
     * Runs moderation off the request thread so create/update can return PENDING immediately.
     */
    @Async("moderationExecutor")
    @Transactional
    public void moderateAfterSubmitAsync(Long carId) {
        Car car = carRepository.findById(carId).orElse(null);
        if (car == null) {
            log.warn("Async moderation skipped — car {} not found", carId);
            return;
        }
        if (car.getStatus() != CarStatus.PENDING_REVIEW) {
            log.info("Async moderation skipped — car {} status is {}", carId, car.getStatus());
            return;
        }
        try {
            moderateAfterSubmit(car);
        } catch (Exception e) {
            log.error("Async moderation failed for car {}: {}", carId, e.getMessage(), e);
            carRepository.findById(carId).ifPresent(c -> {
                if (c.getStatus() == CarStatus.PENDING_REVIEW) {
                    pending(c, "async_error", ModerationDecision.FAILED, null, null,
                            RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
                }
            });
        }
    }

    @Transactional
    public Car moderateAfterSubmit(Car car) {
        User seller = car.getSellerUser();
        Long userId = seller != null ? seller.getId() : null;

        // 1) Hard posting rules (/sehifeler/qaydalar) — always enforced, even if AI is off.
        ListingRuleChecker.RuleResult rules = ruleChecker.check(car);
        logEvent(car.getId(), userId, ModerationStage.RULES,
                rules.ok() ? ModerationDecision.APPROVE : ModerationDecision.REJECT,
                "rules", null, null, BigDecimal.ZERO, 0, rules.codes(), rules.messageAz(), null);
        if (!rules.ok()) {
            return reject(car, "rules", rules.messageAz(), null, rules.codes(), null);
        }

        if (!isModerationEnabled()) {
            // Rules passed; AI pipeline off → admin queue (never auto-publish).
            return pending(car, "disabled", ModerationDecision.REVIEW, null, null,
                    RejectionReasons.LOG_AI_DISABLED);
        }

        // Price anomalies are never an automatic rejection: unusual but valid
        // vehicles (damage, parts, classics) need an admin decision.
        PriceOutlierService.PriceOutlierAssessment priceAssessment = priceOutlierService.assess(car);
        if (priceAssessment.outlier()) {
            String note = priceAssessment.moderationNote();
            logEvent(car.getId(), userId, ModerationStage.RULES, ModerationDecision.REVIEW,
                    "price_outlier", null, null, BigDecimal.ZERO, 0,
                    List.of("PRICE_OUTLIER"), note, note);
            return pending(car, "price_outlier", ModerationDecision.REVIEW, null, note, note);
        }

        // 2) Safety (OpenAI Moderation — free)
        String textBlob = buildTextBlob(car);
        OpenAiModerationClient.SafetyResult safety = openAiModerationClient.check(textBlob);
        if (safety.available()) {
            aiUsageService.log("openai", "moderation_safety", userId, 0, BigDecimal.ZERO, true);
        }
        logEvent(car.getId(), userId, ModerationStage.SAFETY,
                safety.flagged() ? ModerationDecision.REJECT : ModerationDecision.APPROVE,
                "openai_moderation", 0, 0, BigDecimal.ZERO, safety.latencyMs(),
                safety.flagged() ? List.of("SAFETY_FLAGGED") : List.of(),
                safety.flagged() ? RejectionReasons.NONCOMPLIANT_CONTENT : null,
                safety.rawJson());
        if (safety.flagged()) {
            return reject(car, "openai_moderation",
                    RejectionReasons.NONCOMPLIANT_CONTENT, null,
                    List.of("SAFETY_FLAGGED"), safety.rawJson());
        }

        // 3) Policy (Gemini → OpenAI fallback)
        PolicyModerationResult policy = geminiModerationClient.moderate(car);
        if (!policy.available() && aiSettingsService.getBoolean("openai_fallback_enabled", true)) {
            policy = openAiPolicyFallbackClient.moderate(car);
        }

        if (policy.available()) {
            String service = "gemini_flash".equals(policy.provider()) ? "gemini" : "openai";
            int tokens = (policy.tokensIn() == null ? 0 : policy.tokensIn())
                    + (policy.tokensOut() == null ? 0 : policy.tokensOut());
            aiUsageService.log(service, "listing_moderation", userId, tokens, policy.costUsd(), true);
        }

        logEvent(car.getId(), userId, ModerationStage.POLICY,
                policy.decision(), policy.provider(),
                policy.tokensIn(), policy.tokensOut(), policy.costUsd(), policy.latencyMs(),
                policy.reasonCodes(), policy.userMessageAz(), policy.rawJson());

        if (!policy.available() || policy.decision() == ModerationDecision.FAILED) {
            return pending(car, policy.provider() != null ? policy.provider() : "failed",
                    ModerationDecision.FAILED, null, policy.rawJson(),
                    RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
        }

        if (policy.decision() == ModerationDecision.REJECT) {
            String userFacing = RejectionReasons.forAiReject(policy.reasonCodes(), policy.userMessageAz());
            return reject(car, policy.provider(), userFacing,
                    policy.confidence(), policy.reasonCodes(), policy.rawJson());
        }

        // Missing confidence is not confidence. A malformed/partial provider APPROVE must
        // never be enough to publish a trusted seller's listing automatically.
        boolean lowConfidence = policy.confidence() == null
                || policy.confidence().compareTo(new BigDecimal("0.55")) < 0;
        boolean unverifiedVideo = policy.reasonCodes() != null
                && policy.reasonCodes().stream().anyMatch(c ->
                c != null && c.equalsIgnoreCase("VIDEO_UNVERIFIED"));
        // Text-only fallback never saw photos/video — never auto-publish.
        boolean mediaBlindFallback = "fallback_gpt".equals(policy.provider());
        if (policy.decision() == ModerationDecision.REVIEW || lowConfidence
                || unverifiedVideo || mediaBlindFallback) {
            // Internal log may mention AI; sellers only get listingNeedsManualReview (no AI).
            String internalNote = unverifiedVideo
                    ? RejectionReasons.LOG_VIDEO_UNVERIFIED
                    : mediaBlindFallback
                    ? RejectionReasons.LOG_MEDIA_BLIND_FALLBACK
                    : (policy.userMessageAz() != null && !policy.userMessageAz().isBlank()
                            ? policy.userMessageAz()
                            : RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
            return pending(car, policy.provider(),
                    unverifiedVideo || mediaBlindFallback ? ModerationDecision.REVIEW : policy.decision(),
                    policy.confidence(),
                    policy.rawJson(),
                    internalNote);
        }

        // 4) Trust gate (APPROVE)
        boolean autoPublish = aiSettingsService.getBoolean("moderation_auto_publish_trusted", true);
        boolean trusted = seller != null && seller.getListingTrust() == ListingTrust.TRUSTED;

        logEvent(car.getId(), userId, ModerationStage.TRUST_GATE,
                trusted && autoPublish ? ModerationDecision.APPROVE : ModerationDecision.REVIEW,
                "trust_gate", null, null, BigDecimal.ZERO, 0,
                List.of(trusted ? "TRUSTED" : "UNTRUSTED"),
                trusted && autoPublish ? "Avtomatik yayım (trusted + AI APPROVE)" : "Admin təsdiqi tələb olunur",
                null);

        if (trusted && autoPublish) {
            car.setStatus(CarStatus.ACTIVE);
            car.setRejectionReason(null);
            car.setModerationDecision(ModerationDecision.APPROVE.name());
            car.setModerationProvider(policy.provider());
            car.setModerationConfidence(policy.confidence());
            car.setModerationCheckedAt(LocalDateTime.now());
            car.setModerationRawJson(policy.rawJson());
            Car saved = carRepository.save(car);
            if (seller != null) {
                notificationService.carApproved(seller.getId(), saved.getId(),
                        saved.getMake() + " " + saved.getModel(), saved.getSlug());
            }
            frontendRevalidateService.revalidateCarListing(saved);
            return saved;
        }

        return pending(car, policy.provider(), ModerationDecision.APPROVE, policy.confidence(),
                policy.rawJson(), RejectionReasons.LOG_AI_APPROVED_AWAITING_ADMIN);
    }

    /**
     * Does NOT record an abuse strike — this is a fully automatic AI decision, no human has
     * looked at it yet. Strikes only accumulate from a human admin's own reject (see
     * AdminService#rejectCar), which reuses this event's stored reasonCodes if the admin
     * confirms it. An unreviewed AI false-positive (e.g. a legitimate photo misread as
     * "SCREENSHOT") must never by itself count toward disabling a real seller's account.
     */
    private Car reject(Car car, String provider, String reason, BigDecimal confidence,
                       List<String> codes, String rawJson) {
        String userFacing = RejectionReasons.sanitizeUserFacing(reason);
        car.setStatus(CarStatus.REJECTED);
        car.setRejectionReason(userFacing);
        car.setModerationDecision(ModerationDecision.REJECT.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(rawJson);
        Car saved = carRepository.save(car);
        User seller = saved.getSellerUser();
        if (seller != null) {
            notificationService.carRejected(seller.getId(), saved.getId(),
                    saved.getMake() + " " + saved.getModel(), userFacing);
        }
        return saved;
    }

    /**
     * @param internalLogMessage admin/event log only — may mention AI. Never shown to sellers.
     */
    private Car pending(Car car, String provider, ModerationDecision decision,
                        BigDecimal confidence, String rawJson, String internalLogMessage) {
        car.setStatus(CarStatus.PENDING_REVIEW);
        car.setRejectionReason(null);
        car.setModerationDecision(decision.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(rawJson);
        Car saved = carRepository.save(car);

        User seller = saved.getSellerUser();
        Long userId = seller != null ? seller.getId() : null;
        logEvent(saved.getId(), userId, ModerationStage.TRUST_GATE, decision, provider,
                null, null, BigDecimal.ZERO, 0, List.of(),
                internalLogMessage, rawJson);

        notificationService.listingSubmittedForReview(saved);

        boolean trusted = seller != null && seller.getListingTrust() == ListingTrust.TRUSTED;
        boolean checkIncomplete = decision == ModerationDecision.FAILED
                || "disabled".equals(provider)
                || "async_error".equals(provider)
                || "failed".equals(provider);
        // Seller notification: no AI wording.
        if (trusted || checkIncomplete) {
            notificationService.listingNeedsManualReview(saved);
        }
        return saved;
    }

    private void logEvent(Long carId, Long userId, ModerationStage stage, ModerationDecision decision,
                          String provider, Integer tokensIn, Integer tokensOut, BigDecimal costUsd,
                          Integer latencyMs, List<String> reasonCodes, String message, String rawJson) {
        try {
            eventRepository.save(AiModerationEvent.builder()
                    .carId(carId)
                    .userId(userId)
                    .stage(stage)
                    .decision(decision)
                    .provider(provider)
                    .tokensIn(tokensIn)
                    .tokensOut(tokensOut)
                    .costUsd(costUsd)
                    .latencyMs(latencyMs)
                    .reasonCodes(reasonCodes == null ? null : objectMapper.writeValueAsString(reasonCodes))
                    .message(message)
                    .rawJson(rawJson)
                    .build());
        } catch (Exception e) {
            log.warn("Failed to persist moderation event: {}", e.getMessage());
        }
    }

    private boolean isModerationEnabled() {
        return moderationEnabledProp && aiSettingsService.getBoolean("ai_moderation_enabled", true);
    }

    private static String buildTextBlob(Car car) {
        String desc = car.getDescription() == null ? "" : car.getDescription().replaceAll("<[^>]+>", " ");
        return String.join(" ",
                nullToEmpty(car.getMake()),
                nullToEmpty(car.getModel()),
                nullToEmpty(car.getLocation()),
                desc);
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }
}
