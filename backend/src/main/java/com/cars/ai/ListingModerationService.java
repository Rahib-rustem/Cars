package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.content.FrontendRevalidateService;
import com.cars.notification.NotificationService;
import com.cars.media.CarMedia;
import com.cars.media.MediaService;
import com.cars.media.MediaType;
import com.cars.user.ListingTrust;
import com.cars.user.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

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
    private final MediaService mediaService;
    private final FrontendRevalidateService frontendRevalidateService;
    private final ObjectMapper objectMapper;
    private final PlatformTransactionManager transactionManager;

    @PersistenceContext
    private EntityManager entityManager;

    @Value("${app.ai.moderation.enabled:true}")
    private boolean moderationEnabledProp;

    /**
     * Runs moderation off the request thread so create/update can return PENDING immediately.
     *
     * <p>Moderation runs in its own transaction and the failure fallback in a fresh one. Before
     * 2026-11-26 both shared one transaction: once a database error had aborted it (REAL-AI-004 —
     * text into a jsonb column), the fallback ran on the dead transaction too, so the listing kept
     * no decision and no admin was ever told.
     *
     * @param carId a listing already committed as PENDING_REVIEW
     */
    @Async("moderationExecutor")
    public void moderateAfterSubmitAsync(Long carId) {
        try {
            new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
                Car car = carRepository.findById(carId).orElse(null);
                if (car == null) {
                    log.warn("Async moderation skipped — car {} not found", carId);
                    return;
                }
                if (car.getStatus() != CarStatus.PENDING_REVIEW) {
                    log.info("Async moderation skipped — car {} status is {}", carId, car.getStatus());
                    return;
                }
                moderateAfterSubmit(car);
            });
        } catch (Exception e) {
            log.error("Async moderation failed for car {}: {}", carId, e.getMessage(), e);
            try {
                new TransactionTemplate(transactionManager).executeWithoutResult(status ->
                        carRepository.findById(carId).ifPresent(c -> {
                            if (c.getStatus() == CarStatus.PENDING_REVIEW) {
                                pending(c, "async_error", ModerationDecision.FAILED, null, null,
                                        RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
                            }
                        }));
            } catch (Exception fallbackFailure) {
                // nothing else can reach the admin from here — keep the real cause in the log
                log.error("Async moderation fallback also failed for car {} (listing stays undecided): {}",
                        carId, fallbackFailure.getMessage(), fallbackFailure);
            }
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
            // raw_json / moderation_raw_json are jsonb: the plain-text note there made PostgreSQL
            // abort the whole moderation transaction — no decision, no admin notified (2026-11-26).
            String json = priceOutlierJson(car, priceAssessment);
            logEvent(car.getId(), userId, ModerationStage.RULES, ModerationDecision.REVIEW,
                    "price_outlier", null, null, BigDecimal.ZERO, 0,
                    List.of("PRICE_OUTLIER"), note, json);
            return pending(car, "price_outlier", ModerationDecision.REVIEW, null, json, note);
        }

        // 2) Safety (OpenAI Moderation — free, always runs regardless of Gemini's clean-approval
        // shortcut below, so NSFW/prohibited photo content can never skip a dedicated check).
        String textBlob = buildTextBlob(car);
        List<String> photoUrls = car.getMedia() == null ? List.of() : car.getMedia().stream()
                .filter(m -> m.getMediaType() == MediaType.IMAGE)
                .map(CarMedia::getUrl)
                .filter(u -> u != null && !u.isBlank())
                .toList();
        OpenAiModerationClient.SafetyResult safety = openAiModerationClient.check(textBlob, photoUrls);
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

        // Hard spend cap: once this month's AI spend reaches ai_hard_cap_usd, skip the paid
        // Gemini/GPT cascade entirely — no further provider spend this month, every listing
        // past this point goes straight to admin review instead. RULES/SAFETY above stay free
        // and always run; only the paid vision calls are gated here.
        double hardCap = aiSettingsService.getDouble("ai_hard_cap_usd", 100);
        BigDecimal spend = aiUsageService.monthToDateSpend();
        if (spend.doubleValue() >= hardCap) {
            String note = "AI aylıq xərc tavanı ($" + hardCap + ") keçilib — admin təsdiqi tələb olunur.";
            Map<String, Object> cap = new LinkedHashMap<>();
            cap.put("kind", "BUDGET_HARD_CAP");
            cap.put("hardCapUsd", hardCap);
            cap.put("monthToDateUsd", spend);
            String json = toJson(cap);
            logEvent(car.getId(), userId, ModerationStage.RULES, ModerationDecision.REVIEW,
                    "budget_hard_cap", null, null, BigDecimal.ZERO, 0,
                    List.of("BUDGET_HARD_CAP"), note, json);
            return pending(car, "budget_hard_cap", ModerationDecision.REVIEW, null, json, note);
        }

        // 3) Cost-aware policy cascade. Gemini Flash-Lite is the inexpensive first pass.
        // It may directly approve only a completely clean, high-confidence result. Any
        // warning, rejection, uncertainty or outage is adjudicated by GPT. In particular,
        // Gemini alone can never reject a seller or send a trusted listing to manual review.
        PolicyModerationResult gemini = geminiModerationClient.moderate(car);
        logPolicyResult(car.getId(), userId, gemini, "google", "listing_moderation_gemini");

        boolean escalatedToGpt = !isCleanHighConfidenceApproval(gemini);
        PolicyModerationResult policy;
        if (!escalatedToGpt) {
            policy = gemini;
        } else {
            policy = openAiPolicyFallbackClient.moderate(car);
            logPolicyResult(car.getId(), userId, policy, "openai", "listing_moderation_gpt");
        }

        if (!policy.available() || policy.decision() == ModerationDecision.FAILED) {
            return pending(car, policy.provider() != null ? policy.provider() : "failed",
                    ModerationDecision.FAILED, null, policy.rawJson(),
                    RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
        }

        // Model disagreement: Gemini actually inspected the photos and raised a concern
        // (REJECT/REVIEW), but the escalated GPT check then approved the same photos. Two
        // models reaching opposite verdicts is genuine uncertainty, not confirmation — trusting
        // GPT's override alone risks silently auto-publishing what one model considered a real
        // problem. An admin makes the call. A Gemini outage/media-prep failure is NOT a
        // disagreement (there is no second opinion to conflict with) — GPT remains the sole
        // arbiter in that case, same as before.
        boolean geminiActivelyFlagged = gemini.available()
                && (gemini.decision() == ModerationDecision.REJECT
                        || gemini.decision() == ModerationDecision.REVIEW);
        if (escalatedToGpt && geminiActivelyFlagged
                && policy.decision() == ModerationDecision.APPROVE) {
            return pending(car, "model_disagreement", ModerationDecision.REVIEW,
                    policy.confidence(), policy.rawJson(),
                    "Gemini və GPT nəticələri fərqlidir — admin təsdiqi tələb olunur.");
        }

        // Automatic rejection requires a confident model decision. A contradictory
        // REJECT with zero/low confidence is uncertainty and belongs in the admin queue.
        boolean lowConfidence = policy.confidence() == null
                || policy.confidence().compareTo(new BigDecimal("0.75")) < 0;
        // GPT vision confidence — including the brand-verifier's own "VISUAL_EVIDENCE_VERIFIED"
        // signal — is self-reported and can be overconfident for fine-grained visual claims.
        // We observed the same BMW media alternate between APPROVE and a 1.0 BRAND_MISMATCH,
        // and a real-photo regression test (RealPhotoModerationManualTest) reproduced a
        // "verified" 0.95 false mismatch on a genuinely correct BMW 320 — the verifier's own
        // "evidence found" claim is not reliable enough to auto-reject a real seller on. Never
        // auto-reject on this claim alone, verified or not; an admin makes the final call.
        boolean disputedVisualEvidence = policy.reasonCodes() != null
                && policy.reasonCodes().stream().anyMatch(code -> code != null &&
                (code.equalsIgnoreCase("BRAND_MISMATCH") || code.equalsIgnoreCase("WATERMARK")));
        if (policy.decision() == ModerationDecision.REJECT && !lowConfidence
                && !disputedVisualEvidence) {
            String userFacing = RejectionReasons.forAiReject(policy.reasonCodes(), policy.userMessageAz());
            return reject(car, policy.provider(), userFacing,
                    policy.confidence(), policy.reasonCodes(), policy.rawJson());
        }

        // Missing confidence is not confidence. A malformed/partial provider decision must
        // never auto-publish or auto-reject a listing.
        boolean unverifiedVideo = policy.reasonCodes() != null
                && policy.reasonCodes().stream().anyMatch(c ->
                c != null && c.equalsIgnoreCase("VIDEO_UNVERIFIED"));
        if (policy.decision() == ModerationDecision.REVIEW || lowConfidence
                || disputedVisualEvidence
                || unverifiedVideo) {
            // Internal log may mention AI; sellers only get listingNeedsManualReview (no AI).
            String internalNote = unverifiedVideo
                    ? RejectionReasons.LOG_VIDEO_UNVERIFIED
                    : (policy.userMessageAz() != null && !policy.userMessageAz().isBlank()
                            ? policy.userMessageAz()
                            : RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
            return pending(car, policy.provider(), ModerationDecision.REVIEW,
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
            Car queued = reloadIfStillQueued(car);
            if (queued == null) {
                return publishedOrCurrent(car);
            }
            car = queued;
            // Originals were inspected above. Stamp only at the publication boundary so a
            // user-supplied Avtoline watermark can never masquerade as a system watermark.
            if (!mediaService.watermarkApprovedListing(car)) {
                return pending(car, "watermark", ModerationDecision.FAILED,
                        policy.confidence(), policy.rawJson(),
                        RejectionReasons.LOG_AI_CHECK_INCOMPLETE);
            }
            car.setStatus(CarStatus.ACTIVE);
            car.setRejectionReason(null);
            car.setModerationDecision(ModerationDecision.APPROVE.name());
            car.setModerationProvider(policy.provider());
            car.setModerationConfidence(policy.confidence());
            car.setModerationCheckedAt(LocalDateTime.now());
            car.setModerationRawJson(asJsonb(policy.rawJson()));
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
        Car queued = reloadIfStillQueued(car);
        if (queued == null) {
            return publishedOrCurrent(car);
        }
        car = queued;
        String userFacing = RejectionReasons.sanitizeUserFacing(reason);
        car.setStatus(CarStatus.REJECTED);
        car.setRejectionReason(userFacing);
        car.setModerationDecision(ModerationDecision.REJECT.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(asJsonb(rawJson));
        Car saved = carRepository.save(car);
        User seller = saved.getSellerUser();
        if (seller != null) {
            notificationService.carRejected(seller.getId(), saved.getId(),
                    saved.getMake() + " " + saved.getModel(), userFacing);
        }
        return saved;
    }

    /**
     * Admin (or an earlier trusted publish) may have already taken the listing live while
     * this long AI call was still in flight. Drop the persistence-context copy so we see
     * that commit, and never overwrite ACTIVE/SOLD.
     */
    private Car reloadIfStillQueued(Car car) {
        Long id = car.getId();
        entityManager.detach(car);
        entityManager.clear();
        Car latest = carRepository.findById(id).orElse(null);
        if (latest == null || latest.getStatus() != CarStatus.PENDING_REVIEW) {
            log.info("Automated moderation write skipped — car {} is {}",
                    id, latest == null ? "missing" : latest.getStatus());
            return null;
        }
        return latest;
    }

    private Car publishedOrCurrent(Car car) {
        return car.getId() == null ? car : carRepository.findById(car.getId()).orElse(car);
    }

    /** @param internalLogMessage admin/event log only — may mention AI. Never shown to sellers. */
    private Car pending(Car car, String provider, ModerationDecision decision,
                        BigDecimal confidence, String rawJson, String internalLogMessage) {
        Car queued = reloadIfStillQueued(car);
        if (queued == null) {
            return publishedOrCurrent(car);
        }
        car = queued;
        car.setStatus(CarStatus.PENDING_REVIEW);
        car.setRejectionReason(null);
        car.setModerationDecision(decision.name());
        car.setModerationProvider(provider);
        car.setModerationConfidence(confidence);
        car.setModerationCheckedAt(LocalDateTime.now());
        car.setModerationRawJson(asJsonb(rawJson));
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
        // Its own transaction: a failed audit row used to abort the caller's moderation transaction
        // (PostgreSQL refuses every later statement), although this catch made it look harmless.
        TransactionTemplate requiresNew = new TransactionTemplate(transactionManager);
        requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        try {
            AiModerationEvent event = AiModerationEvent.builder()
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
                    .rawJson(asJsonb(rawJson))
                    .build();
            requiresNew.executeWithoutResult(status -> eventRepository.save(event));
        } catch (Exception e) {
            log.warn("Failed to persist moderation event (car {}, stage {}): {}", carId, stage, e.getMessage());
        }
    }

    /**
     * raw_json and moderation_raw_json are jsonb columns. A non-JSON string there is not a
     * swallowed warning: PostgreSQL aborts the transaction, so the listing loses its decision
     * and the admin is never notified. Valid JSON passes through; anything else is kept, wrapped.
     *
     * @param raw provider payload or internal note, may be null
     * @return raw itself when it is JSON, {"text": raw} otherwise, null for null/blank
     * @example asJsonb("{\"a\":1}") → "{\"a\":1}"; asJsonb("PRICE_OUTLIER: …") → "{\"text\":\"PRICE_OUTLIER: …\"}"
     */
    String asJsonb(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            objectMapper.readTree(raw);
            return raw;
        } catch (Exception notJson) {
            log.warn("Moderation raw payload is not JSON, stored wrapped: {}", notJson.getMessage());
            return toJson(Map.of("text", raw));
        }
    }

    private String priceOutlierJson(Car car, PriceOutlierService.PriceOutlierAssessment a) {
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("kind", "PRICE_OUTLIER");
        json.put("price", car.getPrice());
        json.put("currency", a.currency() == null ? null : a.currency().name());
        json.put("median", a.median());
        json.put("lowerBound", a.lowerBound());
        json.put("upperBound", a.upperBound());
        json.put("comparables", a.comparableCount());
        json.put("conditionRelaxed", a.relaxedForCondition());
        return toJson(json);
    }

    private String toJson(Map<String, ?> value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            // a Map of strings/numbers always serializes; keep the column valid regardless
            log.warn("Moderation payload serialization failed: {}", e.getMessage());
            return null;
        }
    }

    private boolean isCleanHighConfidenceApproval(PolicyModerationResult result) {
        return result != null
                && result.available()
                && result.decision() == ModerationDecision.APPROVE
                && result.confidence() != null
                && result.confidence().compareTo(new BigDecimal("0.95")) >= 0
                && (result.reasonCodes() == null || result.reasonCodes().isEmpty());
    }

    private void logPolicyResult(Long carId, Long userId, PolicyModerationResult result,
                                 String billingProvider, String billingOperation) {
        if (result == null) {
            return;
        }
        if (result.available()) {
            int tokens = (result.tokensIn() == null ? 0 : result.tokensIn())
                    + (result.tokensOut() == null ? 0 : result.tokensOut());
            aiUsageService.log(billingProvider, billingOperation, userId,
                    tokens, result.costUsd(), true);
        }
        logEvent(carId, userId, ModerationStage.POLICY,
                result.decision(), result.provider(),
                result.tokensIn(), result.tokensOut(), result.costUsd(), result.latencyMs(),
                result.reasonCodes(), result.userMessageAz(), result.rawJson());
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
