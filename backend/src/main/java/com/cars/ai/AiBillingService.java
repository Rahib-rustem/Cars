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
    private final GeminiModerationClient geminiModerationClient;
    private final OpenAiModerationClient openAiModerationClient;
    private final OpenAiPolicyFallbackClient openAiPolicyFallbackClient;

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

        List<AiDashboardResponse.ServiceHealth> services = new ArrayList<>();
        services.add(health("gemini", "Google Gemini Flash", geminiModerationClient.isConfigured(),
                usageLogRepository.countByServiceSince("gemini", from), costFor("gemini")));
        services.add(health("openai_moderation", "OpenAI Moderation", openAiModerationClient.isConfigured(),
                usageLogRepository.countByServiceSince("openai", from), costFor("openai")));
        services.add(health("openai_fallback", "OpenAI GPT-4o-mini fallback", openAiPolicyFallbackClient.isConfigured(),
                0, BigDecimal.ZERO));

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

    private BigDecimal costFor(String service) {
        return usageService.serviceStats().stream()
                .filter(m -> service.equals(m.get("service")))
                .map(m -> (BigDecimal) m.get("costUsd"))
                .findFirst()
                .orElse(BigDecimal.ZERO);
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
