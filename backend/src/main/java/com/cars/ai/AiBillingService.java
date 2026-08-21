package com.cars.ai;

import com.cars.ai.dto.AiBillingAccountResponse;
import com.cars.ai.dto.AiDashboardResponse;
import com.cars.ai.dto.UpdateAiBillingRequest;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AiBillingService {

    private final AiBillingAccountRepository billingRepository;
    private final AiUsageLogRepository usageLogRepository;
    private final AiUsageService usageService;
    private final AiSettingsService settingsService;
    private final OpenAiModerationClient openAiModerationClient;
    private final OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    private final GeminiModerationClient geminiModerationClient;

    @Transactional(readOnly = true)
    public List<AiBillingAccountResponse> listBilling() {
        return billingRepository.findAll().stream().map(AiBillingAccountResponse::from).toList();
    }

    @Transactional
    public AiBillingAccountResponse updateBilling(String provider, UpdateAiBillingRequest req, Long adminId) {
        AiBillingAccount account = billingRepository.findById(provider)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND, "provider", provider));
        account.setStatus(req.getStatus());
        account.setLastPaymentAt(req.getLastPaymentAt());
        account.setNextPaymentAt(req.getNextPaymentAt());
        if (req.getBillingPortalUrl() != null) {
            account.setBillingPortalUrl(req.getBillingPortalUrl());
        }
        account.setNotes(req.getNotes());
        account.setUpdatedBy(adminId);
        return AiBillingAccountResponse.from(billingRepository.save(account));
    }

    @Transactional(readOnly = true)
    public AiDashboardResponse dashboard() {
        BigDecimal mtd = usageService.monthToDateSpend();
        double budget = settingsService.getDouble("ai_monthly_budget_usd", 50);
        double hardCap = settingsService.getDouble("ai_hard_cap_usd", 100);
        var from = java.time.LocalDate.now().withDayOfMonth(1).atStartOfDay();

        // Both services share the "openai" service key (same provider/API key), so they're
        // distinguished by feature instead — moderation_safety is the free per-photo/text safety
        // scan, listing_moderation (service=openai) is only the paid GPT vision escalation, never
        // the free scan. Querying by service alone (as this used to) double-counted the same
        // combined total onto both dashboard rows.
        List<AiDashboardResponse.ServiceHealth> services = new ArrayList<>();
        services.add(health("openai_moderation", "OpenAI Moderation", openAiModerationClient.isConfigured(),
                usageLogRepository.countByServiceAndFeatureSince("openai", "moderation_safety", from),
                usageLogRepository.sumCostByServiceAndFeatureSince("openai", "moderation_safety", from)));
        services.add(health("openai_vision", "OpenAI GPT-4o-mini Vision", openAiPolicyFallbackClient.isConfigured(),
                usageLogRepository.countByServiceAndFeatureSince("openai", "listing_moderation_gpt", from),
                usageLogRepository.sumCostByServiceAndFeatureSince("openai", "listing_moderation_gpt", from)));
        // Also folds in rows logged under the old "gemini"/"listing_moderation" naming (used
        // before this service/feature split existed) so this card's total always matches the
        // true grand total above, never undercounts pre-migration history.
        services.add(health("gemini_flash", "Google Gemini Flash", geminiModerationClient.isConfigured(),
                usageLogRepository.countByEitherServiceFeatureSince(
                        "google", "listing_moderation_gemini", "gemini", "listing_moderation", from),
                usageLogRepository.sumCostByEitherServiceFeatureSince(
                        "google", "listing_moderation_gemini", "gemini", "listing_moderation", from)));

        return AiDashboardResponse.builder()
                .moderationEnabled(settingsService.getBoolean("ai_moderation_enabled", true))
                .monthToDateSpendUsd(mtd)
                .monthlyBudgetUsd(budget)
                .hardCapUsd(hardCap)
                .budgetWarning(mtd.doubleValue() >= budget * 0.8)
                .hardCapReached(mtd.doubleValue() >= hardCap)
                .services(services)
                .billingAccounts(listBilling())
                .usageByService(usageService.serviceStats())
                .build();
    }

    private static AiDashboardResponse.ServiceHealth health(
            String id, String name, boolean configured, long calls, BigDecimal cost
    ) {
        String status = !configured ? "OFFLINE" : "ONLINE";
        return AiDashboardResponse.ServiceHealth.builder()
                .id(id)
                .name(name)
                .status(status)
                .configured(configured)
                .callsMtd(calls)
                .costMtdUsd(cost)
                .build();
    }
}
