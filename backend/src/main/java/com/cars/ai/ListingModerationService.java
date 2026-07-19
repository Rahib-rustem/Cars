package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.notification.NotificationService;
import com.cars.user.ListingTrust;
import com.cars.user.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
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
    private final OpenAiModerationClient openAiModerationClient;
    private final GeminiModerationClient geminiModerationClient;
    private final OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    private final AiSettingsService aiSettingsService;
    private final AiUsageService aiUsageService;
    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.moderation.enabled:true}")
    private boolean moderationEnabledProp;

    @Transactional
    public Car moderateAfterSubmit(Car car) {
        if (!isModerationEnabled()) {
            car.setStatus(CarStatus.PENDING_REVIEW);
            car.setModerationDecision(ModerationDecision.REVIEW.name());
            car.setModerationProvider("disabled");
            car.setModerationCheckedAt(LocalDateTime.now());
            return carRepository.save(car);
        }

        User seller = car.getSellerUser();
        Long userId = seller != null ? seller.getId() : null;

        // 1) Rules
        ListingRuleChecker.RuleResult rules = ruleChecker.check(car);
        logEvent(car.getId(), userId, ModerationStage.RULES,
                rules.ok() ? ModerationDecision.APPROVE : ModerationDecision.REJECT,
                "rules", null, null, BigDecimal.ZERO, 0, rules.codes(), rules.messageAz(), null);
        if (!rules.ok()) {
            return reject(car, "rules", rules.messageAz(), null, rules.codes(), null);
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
                    "AI yoxlaması tamamlanmadı — admin növbəsinə göndərildi.");
        }

        if (policy.decision() == ModerationDecision.REJECT) {
            String userFacing = RejectionReasons.forAiReject(policy.reasonCodes(), policy.userMessageAz());
            return reject(car, policy.provider(), userFacing,
                    policy.confidence(), policy.reasonCodes(), policy.rawJson());
        }

        boolean lowConfidence = policy.confidence() != null
                && policy.confidence().compareTo(new BigDecimal("0.55")) < 0;
        if (policy.decision() == ModerationDecision.REVIEW || lowConfidence) {
            return pending(car, policy.provider(), ModerationDecision.REVIEW, policy.confidence(),
                    policy.rawJson(), policy.userMessageAz());
        }

        // 4) Trust gate (APPROVE)
        boolean autoPublish = aiSettingsService.getBoolean("moderation_auto_publish_trusted", true);
        boolean trusted = seller != null && seller.getListingTrust() == ListingTrust.TRUSTED;

        logEvent(car.getId(), userId, ModerationStage.TRUST_GATE,
                trusted && autoPublish ? ModerationDecision.APPROVE : ModerationDecision.REVIEW,
                "trust_gate", null, null, BigDecimal.ZERO, 0,
                List.of(trusted ? "TRUSTED" : "UNTRUSTED"),
                trusted && autoPublish ? "Avtomatik yayım" : "Admin təsdiqi tələb olunur",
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
            return saved;
        }

        return pending(car, policy.provider(), ModerationDecision.APPROVE, policy.confidence(),
                policy.rawJson(), "AI təsdiqlədi — admin yoxlaması gözlənilir (təsdiqlənməmiş istifadəçi).");
    }

    private Car reject(Car car, String provider, String reason, BigDecimal confidence,
                       List<String> codes, String rawJson) {
        car.setStatus(CarStatus.REJECTED);
        car.setRejectionReason(reason);
        car.setModerationDecision(ModerationDecision.REJECT.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(rawJson);
        Car saved = carRepository.save(car);
        User seller = saved.getSellerUser();
        if (seller != null) {
            notificationService.carRejected(seller.getId(), saved.getId(),
                    saved.getMake() + " " + saved.getModel(), reason);
        }
        return saved;
    }

    private Car pending(Car car, String provider, ModerationDecision decision,
                        BigDecimal confidence, String rawJson, String message) {
        car.setStatus(CarStatus.PENDING_REVIEW);
        car.setRejectionReason(null);
        car.setModerationDecision(decision.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(rawJson);
        return carRepository.save(car);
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
